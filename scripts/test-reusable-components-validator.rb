require "minitest/autorun"
require "tmpdir"
require "yaml"
require "open3"

class ReusableComponentsValidatorTest < Minitest::Test
  def validate(component)
    Dir.mktmpdir("reusable-components") do |dir|
      File.write(File.join(dir, "component.yml"), YAML.dump(component))
      Open3.capture3("ruby", "scripts/validate-reusable-components.rb", dir)
    end
  end

  def valid_component
    { "name" => "Contact Panel", "type" => "cta", "title" => "Get in touch", "button_url" => "contact.html" }
  end

  def test_accepts_valid_component
    _out, _err, status = validate(valid_component)
    assert status.success?
  end

  def test_rejects_javascript_url
    component = valid_component.merge("button_url" => "javascript:alert(1)")
    _out, err, status = validate(component)
    refute status.success?
    assert_match(/safe local path or HTTPS URL/, err)
  end

  def test_rejects_active_html
    component = valid_component.merge("description" => "<script>alert(1)</script>")
    _out, err, status = validate(component)
    refute status.success?
    assert_match(/unsafe active content/, err)
  end

  def test_rejects_unknown_component_type
    component = valid_component.merge("type" => "raw_html")
    _out, err, status = validate(component)
    refute status.success?
    assert_match(/type is unsupported/, err)
  end
end
