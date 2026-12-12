#!/usr/bin/env ruby
require "yaml"
require "uri"

PATH_TO_DATA = ARGV[0] || "_data/page_builder/home.yml"
ALLOWED_TYPES = %w[hero feature_cards certificate_list cta text image_banner stats timeline testimonials faq logo_grid gallery component].freeze
URL_KEYS = %w[url photo image].freeze

def fail_with(message)
  warn "Page-builder validation failed: #{message}"
  exit 1
end

def safe_css_value?(value)
  value.is_a?(String) && value.length <= 160 &&
    !value.match?(/[;{}<>:"'()\\\\]/) && !value.match?(/url|expression|javascript|@import/i)
end

def validate_url(value, path)
  return if value.nil? || value == ""
  fail_with("#{path} must be a string") unless value.is_a?(String)
  fail_with("#{path} contains whitespace or control characters") if value.match?(/[\s\x00-\x1F\\]/)

  safe = if value.start_with?("/")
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

  fail_with("#{path} must be a safe local path or https/mailto/tel URL") unless safe
end

def walk(value, path = "$", key = nil)
  case value
  when Hash
    value.each do |child_key, child|
      child_path = "#{path}.#{child_key}"
      validate_url(child, child_path) if child_key.to_s.end_with?("_url") || URL_KEYS.include?(child_key.to_s)
      walk(child, child_path, child_key)
    end
  when Array
    value.each_with_index { |child, index| walk(child, "#{path}[#{index}]") }
  when String
    fail_with("#{path} contains control characters") if value.match?(/[\x00-\x08\x0B\x0C\x0E-\x1F]/)
    fail_with("#{path} contains unsafe active content") if value.match?(/<\s*(?:script|iframe|object|embed|svg|math|style|form|input|button|video|audio|source|link|meta|base)\b|\bon[a-z][a-z0-9_-]*\s*=|\bstyle\s*=|\b(?:href|src|xlink:href|formaction|srcdoc)\s*=\s*["\x27]?\s*(?:javascript|vbscript|data):|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/i)
  end
end

begin
  data = YAML.safe_load_file(PATH_TO_DATA, permitted_classes: [], permitted_symbols: [], aliases: false)
rescue Psych::Exception => error
  fail_with("invalid YAML: #{error.message}")
end

fail_with("root must be a mapping") unless data.is_a?(Hash)
fail_with("design must be a mapping") unless data["design"].is_a?(Hash)
fail_with("sections must be a non-empty array") unless data["sections"].is_a?(Array) && !data["sections"].empty?

walk(data)

data.fetch("design").each do |key, value|
  next unless %w[accent surface pageBackground text muted radius sectionSpacing].include?(key)
  fail_with("design.#{key} contains unsafe CSS") unless safe_css_value?(value)
end

data.fetch("sections").each_with_index do |section, index|
  path = "sections[#{index}]"
  fail_with("#{path} must be a mapping") unless section.is_a?(Hash)
  fail_with("#{path}.type is unsupported") unless ALLOWED_TYPES.include?(section["type"])
  if section["type"] == "component"
    component_id = section["component_id"]
    fail_with("#{path}.component_id must be a lowercase slug") unless component_id.is_a?(String) && component_id.match?(/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/)
  end

  if section["style"]
    fail_with("#{path}.style must be a mapping") unless section["style"].is_a?(Hash)
    allowed_style_keys = %w[background color textAlign borderRadius width maxWidth minHeight padding margin position top zIndex fontSize fontWeight lineHeight letterSpacing boxShadow opacity tabletWidth tabletMaxWidth tabletMinHeight tabletPadding tabletMargin tabletFontSize tabletLineHeight tabletLetterSpacing mobileWidth mobileMaxWidth mobileMinHeight mobilePadding mobileMargin mobileFontSize mobileLineHeight mobileLetterSpacing]
    section["style"].each do |key, value|
      fail_with("#{path}.style.#{key} is not an editable style property") unless allowed_style_keys.include?(key)
      if key == "position"
        fail_with("#{path}.style.position is not allowed") unless %w[static relative absolute sticky].include?(value)
      elsif key == "zIndex"
        fail_with("#{path}.style.zIndex must be an integer from -1 to 10") unless value.to_s.match?(/\A-?\d+\z/) && (-1..10).cover?(value.to_i)
      elsif key == "opacity"
        fail_with("#{path}.style.opacity must be between 0 and 1") unless value.to_s.match?(/\A(?:0(?:\.\d+)?|1(?:\.0+)?)\z/)
      else
        fail_with("#{path}.style.#{key} contains unsafe CSS") unless safe_css_value?(value)
      end
    end
  end
end

puts "Page-builder data is valid."
