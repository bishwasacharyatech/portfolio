#!/usr/bin/env ruby
require "yaml"
require "uri"

PATH_TO_DATA = ARGV[0] || "_data/page_builder/pages/example.yml"
NODE_TYPES = %w[section container grid columns column heading text image button spacer divider list card component collection contact_details contact_form resume_content].freeze
NODE_KEYS = %w[id type name props style responsive children hidden locked].freeze
ROOT_KEYS = %w[version page title description canonical image robots design nodes].freeze
PROP_KEYS = %w[text markdown src alt href target label items level columns gap component_id caption height variant collection limit showDescription showTags showStatus showDate showFilters featuredOnly emptyMessage category].freeze
VARIANTS = %w[page-hero section section-tight container split section-head grid-2 grid-3 card hero hero-photo card-icon cta-row prose lead eyebrow accent gradient-text muted hero-actions info-list info-row primary secondary].freeze
STYLE_KEYS = %w[display position width height minWidth maxWidth minHeight maxHeight margin marginTop marginRight marginBottom marginLeft padding paddingTop paddingRight paddingBottom paddingLeft gap rowGap columnGap gridTemplateColumns flexDirection justifyContent alignItems alignSelf color background backgroundColor fontFamily fontSize fontWeight lineHeight letterSpacing textAlign textTransform border borderWidth borderStyle borderColor borderRadius boxShadow opacity overflow objectFit transform transition filter textDecoration cursor].freeze
DESIGN_KEYS = (STYLE_KEYS + %w[accent surface]).freeze
MAX_NODES = 300
MAX_DEPTH = 12

def fail_with(message)
  warn "Page document validation failed: #{message}"
  exit 1
end

def safe_url?(value)
  return true if value.nil? || value == ""
  return false unless value.is_a?(String) && !value.match?(/[\s\x00-\x1F\\]/)
  if value.start_with?("/")
    !value.start_with?("//") && !value.split("/").include?("..")
  elsif value.start_with?("./")
    !value.split("/").include?("..")
  elsif value.start_with?("#")
    true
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

def safe_text!(value, path, limit = 5000)
  fail_with("#{path} must be text") unless value.is_a?(String)
  fail_with("#{path} exceeds #{limit} characters") if value.length > limit
  fail_with("#{path} contains control characters") if value.match?(/[\x00-\x08\x0B\x0C\x0E-\x1F]/)
  fail_with("#{path} contains unsafe active content") if value.match?(/<\s*script\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|<\s*iframe\b|<\s*object\b|<\s*embed\b|\bon[a-z]+\s*=/i)
end

def validate_style!(style, path, allowed_keys = STYLE_KEYS)
  fail_with("#{path} must be a mapping") unless style.is_a?(Hash)
  unknown = style.keys.map(&:to_s) - allowed_keys
  fail_with("#{path} contains unsupported properties: #{unknown.join(', ')}") unless unknown.empty?
  style.each do |key, value|
    fail_with("#{path}.#{key} must be a short string") unless value.is_a?(String) && value.length <= 160
    # Values are data, not CSS source. Reject declaration-breaking tokens,
    # escapes, comments, executable functions, and browser-specific bindings.
    fail_with("#{path}.#{key} contains unsafe CSS") if value.match?(/url\s*\(|expression\s*\(|javascript:|@import|[{};<>\\]|-moz-binding|behavior\s*:|!important|\/\*|\*\//i)
    fail_with("#{path}.#{key} contains unsupported CSS characters") if value.match?(/[\x00-\x1F"']/)
    fail_with("#{path}.#{key} is too complex") if value.length > 120
  end
end

$count = 0
$ids = {}

def validate_node!(node, path, depth)
  fail_with("#{path} exceeds maximum nesting depth #{MAX_DEPTH}") if depth > MAX_DEPTH
  fail_with("#{path} must be a mapping") unless node.is_a?(Hash)
  unknown = node.keys.map(&:to_s) - NODE_KEYS
  fail_with("#{path} contains unsupported fields: #{unknown.join(', ')}") unless unknown.empty?

  id = node["id"]
  fail_with("#{path}.id must be a unique stable slug") unless id.is_a?(String) && id.match?(/\A[a-zA-Z0-9][a-zA-Z0-9_-]{2,63}\z/)
  fail_with("#{path}.id is duplicated") if $ids[id]
  $ids[id] = true

  type = node["type"]
  fail_with("#{path}.type is unsupported") unless NODE_TYPES.include?(type)
  $count += 1
  fail_with("document exceeds #{MAX_NODES} nodes") if $count > MAX_NODES

  safe_text!(node["name"], "#{path}.name", 80) if node.key?("name")
  %w[hidden locked].each { |flag| fail_with("#{path}.#{flag} must be true or false") if node.key?(flag) && node[flag] != true && node[flag] != false }
  props = node.fetch("props", {})
  fail_with("#{path}.props must be a mapping") unless props.is_a?(Hash)
  unknown_props = props.keys.map(&:to_s) - PROP_KEYS
  fail_with("#{path}.props contains unsupported fields: #{unknown_props.join(', ')}") unless unknown_props.empty?
  props.each do |key, value|
    if key.to_s == "level"
      fail_with("#{path}.props.level must be an integer from 1 to 6") unless value.is_a?(Integer) && value.between?(1, 6)
    elsif key.to_s == "columns"
      fail_with("#{path}.props.columns must be an integer from 1 to 6") unless value.is_a?(Integer) && value.between?(1, 6)
    elsif key.to_s == "height"
      fail_with("#{path}.props.height must be a safe CSS length") unless value.is_a?(String) && value.match?(/\A(?:0|[0-9]+(?:\.[0-9]+)?(?:px|rem|em|vh|vw|%))\z/)
    elsif key.to_s == "target"
      fail_with("#{path}.props.target must be _self or _blank") unless %w[_self _blank].include?(value)
    elsif key.to_s == "collection"
      fail_with("#{path}.props.collection must be posts, projects, labs, or certificates") unless %w[posts projects labs certificates].include?(value)
    elsif key.to_s == "limit"
      fail_with("#{path}.props.limit must be an integer from 1 to 50") unless value.is_a?(Integer) && value.between?(1, 50)
    elsif %w[showDescription showTags showStatus showDate showFilters featuredOnly].include?(key.to_s)
      fail_with("#{path}.props.#{key} must be true or false") unless value == true || value == false
    elsif key.to_s == "variant"
      fail_with("#{path}.props.variant is not an approved style variant") unless VARIANTS.include?(value)
    elsif key.to_s == "component_id"
      fail_with("#{path}.props.component_id must be a lowercase slug") unless value.is_a?(String) && value.match?(/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/)
    elsif %w[href src].include?(key.to_s)
      fail_with("#{path}.props.#{key} must be a safe URL or asset path") unless safe_url?(value)
    elsif value.is_a?(String)
      safe_text!(value, "#{path}.props.#{key}", key.to_s == "markdown" ? 5000 : 1200)
    elsif value.is_a?(Array)
      fail_with("#{path}.props.#{key} has too many items") if value.length > 50
      value.each_with_index { |item, i| safe_text!(item, "#{path}.props.#{key}[#{i}]", 500) }
    elsif !value.nil? && !value.is_a?(Integer) && !value.is_a?(Float) && value != true && value != false
      fail_with("#{path}.props.#{key} has an unsupported value type")
    end
  end

  validate_style!(node["style"], "#{path}.style") if node.key?("style")
  if node.key?("responsive")
    responsive = node["responsive"]
    fail_with("#{path}.responsive must be a mapping") unless responsive.is_a?(Hash)
    unknown_views = responsive.keys.map(&:to_s) - %w[tablet mobile]
    fail_with("#{path}.responsive contains unsupported breakpoints") unless unknown_views.empty?
    responsive.each { |view, styles| validate_style!(styles, "#{path}.responsive.#{view}") }
  end

  children = node.fetch("children", [])
  fail_with("#{path}.children must be an array") unless children.is_a?(Array)
  if %w[heading text image button spacer divider list component collection contact_details contact_form resume_content].include?(type) && !children.empty?
    fail_with("#{path} (#{type}) cannot contain child nodes")
  end
  if %w[grid columns].include?(type) && children.any? { |child| !child.is_a?(Hash) || !%w[column card].include?(child["type"]) }
    fail_with("#{path} #{type} may contain only column or card nodes")
  end
  children.each_with_index { |child, index| validate_node!(child, "#{path}.children[#{index}]", depth + 1) }
end

begin
  document = YAML.safe_load_file(PATH_TO_DATA, permitted_classes: [], permitted_symbols: [], aliases: false)
rescue Psych::Exception => error
  fail_with("invalid YAML: #{error.message}")
end

fail_with("root must be a mapping") unless document.is_a?(Hash)
unknown_root = document.keys.map(&:to_s) - ROOT_KEYS
fail_with("root contains unsupported fields: #{unknown_root.join(', ')}") unless unknown_root.empty?
fail_with("version must equal 1") unless document["version"] == 1
fail_with("page must be a lowercase slug") unless document["page"].is_a?(String) && document["page"].match?(/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/)
safe_text!(document["title"], "title", 120) if document.key?("title")
safe_text!(document["description"], "description", 300) if document.key?("description")
%w[canonical image].each { |key| fail_with("#{key} must be a safe URL or asset path") if document.key?(key) && !safe_url?(document[key]) }
if document.key?("robots")
  fail_with("robots contains unsupported directives") unless %w[index-follow noindex-nofollow index-nofollow noindex-follow].include?(document["robots"])
end
fail_with("nodes must be a non-empty array") unless document["nodes"].is_a?(Array) && !document["nodes"].empty?
validate_style!(document["design"], "design", DESIGN_KEYS) if document.key?("design")
document["nodes"].each_with_index { |node, index| validate_node!(node, "nodes[#{index}]", 1) }

puts "Page document is valid (#{$count} nodes)."
