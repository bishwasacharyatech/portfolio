#!/usr/bin/env ruby
require "yaml"
PATH_TO_DATA = "_data/page_builder/home.yml"
ALLOWED_TYPES = %w[hero feature_cards certificate_list cta text image_banner stats timeline testimonials faq logo_grid gallery].freeze
def fail_with(message)
  warn "Page-builder validation failed: #{message}"
  exit 1
end
def walk(value, path = "$")
  case value
  when Hash
    value.each { |key, child| walk(child, "#{path}.#{key}") }
  when Array
    value.each_with_index { |child, index| walk(child, "#{path}[#{index}]") }
  when String
    fail_with("#{path} contains control characters") if value.match?(/[\x00-\x08\x0B\x0C\x0E-\x1F]/)
    fail_with("#{path} contains unsafe active content") if value.match?(/<\s*script\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|<\s*iframe\b|<\s*object\b|<\s*embed\b/i)
  end
end
def safe_css_value?(value)
  value.is_a?(String) && value.length <= 160 &&
    !value.match?(/url\s*\(|expression\s*\(|javascript:|@import|[{};<>]/i)
end
def validate_url(value, path)
  return if value.nil? || value == ""
  return if value.is_a?(String) &&
    (value.start_with?("/", "#", "./", "../") || value.match?(%r{\A(?!//)(?!.*\.\.)[A-Za-z0-9._/-]+\z}) ||
     value.match?(%r{\Ahttps://}i) ||
     value.match?(%r{\Amailto:}i) ||
     value.match?(%r{\Atel:}i))
  fail_with("#{path} must be a local path or https/mailto/tel URL")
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
  if section["style"]
    fail_with("#{path}.style must be a mapping") unless section["style"].is_a?(Hash)
    section["style"].each do |key, value|
      next unless %w[background color textAlign borderRadius].include?(key)
      fail_with("#{path}.style.#{key} contains unsafe CSS") unless safe_css_value?(value)
    end
  end
  section.each do |key, value|
    validate_url(value, "#{path}.#{key}") if key.end_with?("_url") || %w[photo image].include?(key)
  end
end
puts "Page-builder data is valid."
