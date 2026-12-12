require "minitest/autorun"
require "tmpdir"
require "yaml"
require "open3"

class PageDocumentValidatorTest < Minitest::Test
  def validate(document)
    Dir.mktmpdir("page-document") do |dir|
      path = File.join(dir, "page.yml")
      File.write(path, YAML.dump(document))
      Open3.capture3("ruby", "scripts/validate-page-document.rb", path)
    end
  end

  def valid_document
    {
      "version" => 1, "page" => "home", "title" => "Home",
      "nodes" => [
        { "id" => "hero-section", "type" => "section", "children" => [
          { "id" => "hero-heading", "type" => "heading", "props" => { "text" => "Hello" }, "style" => { "fontSize" => "42px" } }
        ] }
      ]
    }
  end

  def test_accepts_valid_nested_document
    _out, _err, status = validate(valid_document)
    assert status.success?
  end

  def test_rejects_unknown_node_type
    document = valid_document
    document["nodes"][0]["type"] = "script"
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/type is unsupported/, err)
  end

  def test_rejects_duplicate_ids
    document = valid_document
    document["nodes"][0]["children"] << { "id" => "hero-heading", "type" => "text", "props" => { "text" => "Duplicate" } }
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/duplicated/, err)
  end

  def test_rejects_javascript_url
    document = valid_document
    document["nodes"][0]["children"][0] = { "id" => "bad-button", "type" => "button", "props" => { "href" => "javascript:alert(1)" } }
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/safe URL or asset path/, err)
  end

  def test_rejects_unsafe_css
    document = valid_document
    document["nodes"][0]["style"] = { "background" => "url(https://evil.test/x)" }
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/unsafe CSS/, err)
  end

  def test_rejects_css_important_override
    document = valid_document
    document["nodes"][0]["style"] = { "color" => "red!important" }
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/unsafe CSS/, err)
  end

  def test_rejects_css_escape_sequences
    document = valid_document
    document["nodes"][0]["style"] = { "color" => "red\\\\3b background:blue" }
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/unsafe CSS/, err)
  end

  def test_rejects_leaf_with_children
    document = valid_document
    document["nodes"][0]["children"][0]["children"] = [{ "id" => "nested-text", "type" => "text" }]
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/cannot contain child nodes/, err)
  end

  def test_rejects_excessive_nesting
    node = { "id" => "deep-node", "type" => "section" }
    13.times { |i| node = { "id" => "deep-#{i}-node", "type" => "section", "children" => [node] } }
    document = valid_document.merge("nodes" => [node])
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/maximum nesting depth/, err)
  end
  def test_accepts_global_design_tokens
    document = valid_document.merge("design" => { "accent" => "#60a5fa", "surface" => "#111a2d", "maxWidth" => "1120px" })
    _out, _err, status = validate(document)
    assert status.success?
  end

  def test_rejects_invalid_heading_level
    document = valid_document
    document["nodes"][0]["children"][0]["props"]["level"] = 7
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/level must be an integer/, err)
  end

  def test_rejects_excessive_column_count
    document = valid_document
    document["nodes"][0]["children"] = [{ "id" => "layout-columns", "type" => "columns", "props" => { "columns" => 12 }, "children" => [] }]
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/columns must be an integer/, err)
  end

  def test_rejects_unsafe_spacer_height
    document = valid_document
    document["nodes"][0]["children"] = [{ "id" => "unsafe-spacer", "type" => "spacer", "props" => { "height" => "10px;color:red" } }]
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/safe CSS length/, err)
  end

  def test_accepts_hidden_and_locked_boolean_flags
    document = valid_document
    document["nodes"][0]["hidden"] = true
    document["nodes"][0]["locked"] = false
    _out, _err, status = validate(document)
    assert status.success?
  end

  def test_rejects_non_boolean_hidden_flag
    document = valid_document
    document["nodes"][0]["hidden"] = "yes"
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/hidden must be true or false/, err)
  end

  def test_accepts_seo_metadata
    document = valid_document.merge(
      "canonical" => "https://example.com/page",
      "image" => "/assets/social-preview.jpg",
      "robots" => "index-follow"
    )
    _out, _err, status = validate(document)
    assert status.success?
  end

  def test_rejects_unsupported_robots_directive
    document = valid_document.merge("robots" => "index-everything")
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/robots contains unsupported directives/, err)
  end

  def test_accepts_dynamic_collection_node
    document = valid_document
    document["nodes"][0]["children"] = [{
      "id" => "posts-grid",
      "type" => "collection",
      "props" => { "collection" => "posts", "limit" => 6, "showDescription" => true }
    }]
    _out, _err, status = validate(document)
    assert status.success?
  end

  def test_rejects_unknown_collection_source
    document = valid_document
    document["nodes"][0]["children"] = [{
      "id" => "unsafe-collection",
      "type" => "collection",
      "props" => { "collection" => "users" }
    }]
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/collection must be posts, projects, labs, or certificates/, err)
  end

  def test_rejects_excessive_collection_limit
    document = valid_document
    document["nodes"][0]["children"] = [{
      "id" => "oversized-collection",
      "type" => "collection",
      "props" => { "collection" => "projects", "limit" => 1000 }
    }]
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/limit must be an integer from 1 to 50/, err)
  end

  def test_rejects_children_on_dynamic_collection_node
    document = valid_document
    document["nodes"][0]["children"] = [{
      "id" => "posts-grid",
      "type" => "collection",
      "props" => { "collection" => "posts" },
      "children" => [{ "id" => "nested-heading", "type" => "heading", "props" => { "text" => "Not allowed", "level" => 2 } }]
    }]
    _out, err, status = validate(document)
    refute status.success?
    assert_match(/\(collection\) cannot contain child nodes/, err)
  end

  def test_accepts_resume_content_node
    document = valid_document
    document["nodes"] = [{ "id" => "resume-content", "type" => "resume_content" }]
    _out, _err, status = validate(document)
    assert status.success?
  end

end
