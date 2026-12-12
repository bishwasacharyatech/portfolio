require "minitest/autorun"
require "tempfile"
require "yaml"
require "open3"

class PageBuilderValidatorTest < Minitest::Test
  VALID_BASE = {
    "design" => { "accent" => "#60a5fa" },
    "sections" => [{ "type" => "hero", "photo" => "assets/profile.jpg", "primary_url" => "projects.html" }]
  }.freeze

  def validate(data)
    Tempfile.create(["page-builder", ".yml"]) do |file|
      file.write(YAML.dump(data))
      file.flush
      Open3.capture3("ruby", "scripts/validate-page-builder.rb", file.path)
    end
  end

  def test_accepts_safe_local_and_https_urls
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["image"] = "/assets/banner.webp"
    data["sections"][0]["button_url"] = "https://example.com/work"
    data["sections"][0]["nested"] = [{ "image" => "./assets/card.png" }]
    _out, _err, status = validate(data)
    assert status.success?
  end

  def test_accepts_global_component_reference
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0] = { "type" => "component", "component_id" => "shared-contact-panel" }
    _out, _err, status = validate(data)
    assert status.success?
  end

  def test_rejects_invalid_global_component_reference
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0] = { "type" => "component", "component_id" => "../private" }
    _out, err, status = validate(data)
    refute status.success?
    assert_match(/component_id must be a lowercase slug/, err)
  end

  def test_rejects_protocol_relative_url
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["image"] = "//attacker.example/image.svg"
    _out, err, status = validate(data)
    refute status.success?
    assert_match(/safe local path/, err)
  end

  def test_rejects_parent_directory_traversal
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["photo"] = "../private/file.png"
    _out, _err, status = validate(data)
    refute status.success?
  end

  def test_rejects_unencrypted_http
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["button_url"] = "http://example.com"
    _out, _err, status = validate(data)
    refute status.success?
  end

  def test_rejects_active_content_in_nested_fields
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["items"] = [{ "image" => "javascript:alert(1)" }]
    _out, _err, status = validate(data)
    refute status.success?
  end

  def test_accepts_advanced_layout_properties
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["style"] = {
      "width" => "100%", "maxWidth" => "1200px", "padding" => "32px 5%",
      "position" => "relative", "zIndex" => 2, "opacity" => "0.9",
      "boxShadow" => "0 8px 24px #0002"
    }
    _out, _err, status = validate(data)
    assert status.success?
  end

  def test_rejects_style_injection_and_unknown_properties
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["style"] = { "padding" => "12px; background:url(https://evil.example/x)" }
    _out, _err, status = validate(data)
    refute status.success?

    data["sections"][0]["style"] = { "onmouseover" => "alert(1)" }
    _out, _err, status = validate(data)
    refute status.success?
  end

  def test_accepts_tablet_and_mobile_overrides
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["style"] = {
      "tabletPadding" => "24px 4%", "mobilePadding" => "16px",
      "tabletWidth" => "100%", "mobileFontSize" => "15px"
    }
    _out, _err, status = validate(data)
    assert status.success?
  end

  def test_accepts_mail_and_telephone_links
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["contact_url"] = "mailto:hello@example.com"
    data["sections"][0]["phone_url"] = "tel:+977123456789"
    _out, _err, status = validate(data)
    assert status.success?
  end

  def test_rejects_https_urls_with_embedded_credentials
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["button_url"] = "https://user:pass@example.com/path"
    _out, _err, status = validate(data)
    refute status.success?
  end
  def test_rejects_inline_event_handler_html
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["body"] = %q(<img src="x" onerror="alert(1)">)
    _out, err, status = validate(data)
    refute status.success?
    assert_match(/unsafe active content/, err)
  end

  def test_rejects_svg_and_inline_style_markup
    data = Marshal.load(Marshal.dump(VALID_BASE))
    data["sections"][0]["body"] = %q(<svg><a xlink:href="javascript:alert(1)">x</a></svg>)
    _out, err, status = validate(data)
    refute status.success?
    assert_match(/unsafe active content/, err)

    data["sections"][0]["body"] = %q(<div style="background:url(https://evil.example)">x</div>)
    _out, err, status = validate(data)
    refute status.success?
    assert_match(/unsafe active content/, err)
  end

end
