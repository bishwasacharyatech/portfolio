#!/usr/bin/env ruby
require "yaml"
require "uri"

COMPONENT_DIR = ARGV[0] || "_data/page_builder/components"
ALLOWED_TYPES = %w[text cta feature_card].freeze
ALLOWED_FIELDS = %w[name type eyebrow title description body icon button_label button_url].freeze
TEXT_LIMITS = { "name" => 100, "eyebrow" => 120, "title" => 180, "description" => 1200, "body" => 5000, "icon" => 32, "button_label" => 80 }.freeze

def fail_with(message)
  warn "Reusable component validation failed: #{message}"
  exit 1
end

def safe_url?(value)
  return true if value.nil? || value == ""
  return false unless value.is_a?(String) && !value.match?(/[\s\x00-\x1F\\]/)

  if value.start_with?("/")
    !value.start_with?("//") && !value.split("/").include?("..")
  elsif value.start_with?("./")
    !value.split("/").include?("..")
  elsif value.match?(/\Ahttps:\/\//i)
    begin
      uri = URI.parse(value)
      uri.is_a?(URI::HTTPS) && !uri.host.to_s.empty? && uri.userinfo.nil?
    rescue URI::InvalidURIError
      false
    end
  else
    value.match?(/\A[A-Za-z0-9][A-Za-z0-9._\/-]*\z/) && !value.split("/").include?("..")
  end
end

files = Dir.glob(File.join(COMPONENT_DIR, "*.yml")).sort
files.each do |path|
  begin
    component = YAML.safe_load_file(path, permitted_classes: [], permitted_symbols: [], aliases: false)
  rescue Psych::Exception => error
    fail_with("#{path} contains invalid YAML: #{error.message}")
  end

  fail_with("#{path} must contain a mapping") unless component.is_a?(Hash)
  unknown = component.keys - ALLOWED_FIELDS
  fail_with("#{path} contains unsupported fields: #{unknown.join(', ')}") unless unknown.empty?
  fail_with("#{path}.type is unsupported") unless ALLOWED_TYPES.include?(component["type"])
  %w[name title].each do |key|
    fail_with("#{path}.#{key} is required") unless component[key].is_a?(String) && !component[key].strip.empty?
  end
  TEXT_LIMITS.each do |key, limit|
    value = component[key]
    next if value.nil?
    fail_with("#{path}.#{key} must be text") unless value.is_a?(String)
    fail_with("#{path}.#{key} exceeds #{limit} characters") if value.length > limit
    fail_with("#{path}.#{key} contains unsafe active content") if value.match?(/<\s*script\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|<\s*iframe\b|<\s*object\b|<\s*embed\b/i)
    fail_with("#{path}.#{key} contains control characters") if value.match?(/[\x00-\x08\x0B\x0C\x0E-\x1F]/)
  end
  fail_with("#{path}.button_url must be a safe local path or HTTPS URL") unless safe_url?(component["button_url"])
end

puts "Reusable components are valid (#{files.length} files)."
