#!/usr/bin/env ruby
require "yaml"
require "uri"

ALLOWED_TAGS = %w[
  main div section nav header footer h1 h2 h3 h4 h5 h6 p span strong em a img
  ul ol li figure figcaption details summary textarea label select option hr br
].freeze
VOID_TAGS = %w[img hr br].freeze
ALLOWED_ATTRIBUTES = %w[id class href src alt title target rel placeholder value].freeze
ALLOWED_STYLES = %w[
  border-top display width height min-width max-width min-height max-height padding margin
  color background background-color border border-width border-style border-color
  border-radius box-shadow font-family font-size font-weight line-height
  letter-spacing text-align text-decoration text-transform position top right bottom
  left z-index object-fit object-position gap flex flex-direction flex-wrap
  justify-content align-items grid-template-columns overflow opacity
].freeze
MAX_NODES = 350
MAX_DEPTH = 14
MAX_TEXT = 5000

def fail_with(message)
  warn "Builder page validation failed: #{message}"
  exit 1
end

def safe_url?(value)
  return false unless value.is_a?(String) && value.length <= 2048
  return false if value.match?(/[\s\x00-\x1F\\]/)

  if value.start_with?("/")
    !value.start_with?("//") && !value.split("/").include?("..")
  elsif value.start_with?("#")
    true
  elsif value.start_with?("./")
    !value.split("/").include?("..")
  elsif value.match?(/\Ahttps:\/\//i)
    begin
      uri = URI.parse(value)
      uri.is_a?(URI::HTTPS) && !uri.host.to_s.empty? && uri.userinfo.nil?
    rescue URI::InvalidURIError
      false
    end
  elsif value.match?(/\Amailto:/i)
    value.match?(/\Amailto:[^@\s]+@[^@\s]+\z/i)
  elsif value.match?(/\Atel:/i)
    value.match?(/\Atel:\+?[0-9().-]{3,32}\z/i)
  else
    value.match?(/\A[A-Za-z0-9][A-Za-z0-9._\/-]*\z/) && !value.split("/").include?("..")
  end
end

def safe_css_value?(value)
  value.is_a?(String) && value.length <= 180 &&
    !value.match?(/[;{}<>"'\\\\]/) &&
    !value.match?(/url|expression|javascript|@import|behavior|binding/i)
end

def validate_node(node, path, depth, counter)
  fail_with("#{path} exceeds the maximum nesting depth") if depth > MAX_DEPTH
  fail_with("#{path} must be a mapping") unless node.is_a?(Hash)
  counter[0] += 1
  fail_with("page exceeds #{MAX_NODES} elements") if counter[0] > MAX_NODES

  allowed_keys = %w[type tag text attributes style children]
  unknown = node.keys - allowed_keys
  fail_with("#{path} contains unsupported fields: #{unknown.join(', ')}") unless unknown.empty?

  if node["type"] == "text"
    fail_with("#{path}.text must be a string") unless node["text"].is_a?(String)
    fail_with("#{path}.text is too long") if node["text"].length > MAX_TEXT
    fail_with("#{path} text node cannot contain element fields") if node["tag"] || node["attributes"] || node["style"] || node["children"]
    return
  end

  tag = node["tag"]
  fail_with("#{path}.tag is not allowed") unless ALLOWED_TAGS.include?(tag)
  fail_with("#{path}.text must be a string") if node.key?("text") && !node["text"].is_a?(String)
  fail_with("#{path}.text is too long") if node.fetch("text", "").to_s.length > MAX_TEXT

  attrs = node.fetch("attributes", {})
  fail_with("#{path}.attributes must be a mapping") unless attrs.is_a?(Hash)
  attrs.each do |key, value|
    fail_with("#{path}.attributes.#{key} is not allowed") unless ALLOWED_ATTRIBUTES.include?(key)
    fail_with("#{path}.attributes.#{key} must be a string") unless value.is_a?(String)
    fail_with("#{path}.attributes.#{key} is too long") if value.length > 2048
    if %w[href src].include?(key)
      fail_with("#{path}.attributes.#{key} is unsafe") unless safe_url?(value)
    elsif key == "target"
      fail_with("#{path}.attributes.target is invalid") unless %w[_self _blank].include?(value)
    elsif key == "class"
      fail_with("#{path}.attributes.class contains invalid tokens") unless value.match?(/\A[A-Za-z0-9 _-]{0,240}\z/)
    elsif key == "id"
      fail_with("#{path}.attributes.id contains invalid tokens") unless value.match?(/\A[A-Za-z][A-Za-z0-9_-]{0,80}\z/)
    elsif key == "rel"
      fail_with("#{path}.attributes.rel contains invalid characters") unless value.match?(/\A[A-Za-z0-9 _-]{0,120}\z/)
    end
  end

  if tag == "a" && attrs["target"] == "_blank" && !attrs.fetch("rel", "").split.include?("noopener")
    fail_with("#{path} links opening a new tab must include rel=noopener")
  end
  if tag == "img"
    fail_with("#{path} image requires src and alt attributes") unless attrs["src"] && attrs.key?("alt")
  end

  styles = node.fetch("style", {})
  fail_with("#{path}.style must be a mapping") unless styles.is_a?(Hash)
  fail_with("#{path}.style has too many declarations") if styles.length > 32
  styles.each do |key, value|
    fail_with("#{path}.style.#{key} is not allowed") unless ALLOWED_STYLES.include?(key)
    fail_with("#{path}.style.#{key} contains unsafe CSS") unless safe_css_value?(value)
  end

  children = node.fetch("children", [])
  fail_with("#{path}.children must be an array") unless children.is_a?(Array)
  fail_with("#{path} void element cannot have children") if VOID_TAGS.include?(tag) && !children.empty?
  children.each_with_index { |child, index| validate_node(child, "#{path}.children[#{index}]", depth + 1, counter) }
end

Dir.glob("_builder_pages/*.{md,markdown}").sort.each do |file|
  raw = File.read(file, encoding: "UTF-8")
  match = raw.match(/\A---\s*\r?\n(.*?)\r?\n---\s*(?:\r?\n|\z)/m)
  fail_with("#{file} must begin with YAML front matter") unless match

  begin
    data = YAML.safe_load(match[1], permitted_classes: [], permitted_symbols: [], aliases: false)
  rescue Psych::Exception => error
    fail_with("#{file} has invalid YAML: #{error.message}")
  end
  fail_with("#{file} front matter must be a mapping") unless data.is_a?(Hash)
  fail_with("#{file} title is required") unless data["title"].is_a?(String) && !data["title"].strip.empty?
  fail_with("#{file} description must be a string") if data.key?("description") && !data["description"].is_a?(String)

  slug = File.basename(file).sub(/\.(md|markdown)\z/, "")
  fail_with("#{file} filename must use a lowercase kebab-case slug") unless slug.match?(/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/)
  fail_with("#{file} would overwrite an existing root page") if File.file?("#{slug}.html")
  fail_with("#{file} would overwrite an existing directory route") if File.file?("#{slug}/index.html")

  content = data["builder_content"]
  fail_with("#{file} builder_content must be a mapping") unless content.is_a?(Hash)
  fail_with("#{file} builder_content.version must be 1") unless content["version"] == 1
  nodes = content["nodes"]
  fail_with("#{file} must contain at least one node") unless nodes.is_a?(Array) && !nodes.empty?
  counter = [0]
  nodes.each_with_index { |node, index| validate_node(node, "#{file}.nodes[#{index}]", 1, counter) }
end

puts "Custom builder pages are valid."
