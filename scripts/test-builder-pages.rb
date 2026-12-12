require "minitest/autorun"
require "tmpdir"
require "fileutils"
require "yaml"
require "open3"

class BuilderPagesValidatorTest < Minitest::Test
  VALID_NODE = {
    "tag" => "section",
    "attributes" => { "class" => "hero" },
    "style" => { "padding" => "48px 5%", "background-color" => "#101d35" },
    "children" => [
      { "tag" => "h1", "children" => [{ "type" => "text", "text" => "Hello world" }] },
      { "tag" => "a", "attributes" => { "href" => "/contact.html", "class" => "btn", "target" => "_blank", "rel" => "noopener noreferrer" }, "children" => [{ "type" => "text", "text" => "Contact" }] }
    ]
  }.freeze

  def run_validator(page)
    Dir.mktmpdir("builder-pages") do |dir|
      FileUtils.mkdir_p(File.join(dir, "_builder_pages"))
      yaml = YAML.dump(page).sub(/\\A---\\s*\\n/, "")\n      File.write(File.join(dir, "_builder_pages", "sample.md"), "---\\n#{yaml}---\\n")
      script = File.expand_path("validate-builder-pages.rb", __dir__)
      Open3.capture3("ruby", script, chdir: dir)
    end
  end

  def base_page
    {
      "title" => "Sample page",
      "description" => "A safe page",
      "builder_content" => { "version" => 1, "nodes" => [Marshal.load(Marshal.dump(VALID_NODE))] }
    }
  end

  def test_accepts_safe_page
    _out, err, status = run_validator(base_page)
    assert status.success?, err
  end

  def test_rejects_script_tag
    page = base_page
    page["builder_content"]["nodes"][0]["tag"] = "script"
    _out, err, status = run_validator(page)
    refute status.success?
    assert_match(/tag is not allowed/, err)
  end

  def test_rejects_javascript_link
    page = base_page
    page["builder_content"]["nodes"][0]["children"][1]["attributes"]["href"] = "javascript:alert(1)"
    _out, err, status = run_validator(page)
    refute status.success?
    assert_match(/unsafe/, err)
  end

  def test_rejects_event_handler_attribute
    page = base_page
    page["builder_content"]["nodes"][0]["attributes"]["onmouseover"] = "alert(1)"
    _out, err, status = run_validator(page)
    refute status.success?
  end

  def test_rejects_unsafe_css
    page = base_page
    page["builder_content"]["nodes"][0]["style"]["background"] = "red;position:fixed"
    _out, err, status = run_validator(page)
    refute status.success?
  end

  def test_rejects_missing_image_alt
    page = base_page
    page["builder_content"]["nodes"] = [{ "tag" => "img", "attributes" => { "src" => "/assets/test.jpg" }, "children" => [] }]
    _out, err, status = run_validator(page)
    refute status.success?
    assert_match(/requires src and alt/, err)
  end

  def test_rejects_unknown_fields
    page = base_page
    page["builder_content"]["nodes"][0]["script"] = "alert(1)"
    _out, err, status = run_validator(page)
    refute status.success?
  end

  def test_rejects_excessive_nesting
    node = { "type" => "text", "text" => "deep" }
    16.times { node = { "tag" => "div", "children" => [node] } }
    page = base_page
    page["builder_content"]["nodes"] = [node]
    _out, err, status = run_validator(page)
    refute status.success?
    assert_match(/nesting depth/, err)
  end
end
