require "rails_helper"

RSpec.describe Shared::Helpers::HtmlTextCleaner do
  describe ".clean" do
    it "returns nil for blank input" do
      expect(described_class.clean(nil)).to be_nil
      expect(described_class.clean("   ")).to be_nil
    end

    it "strips HTML tags, preserves line breaks, and decodes HTML entities" do
      raw = "<p><strong>Introduction</strong></p><p>Line 1<br/>Line &amp; 2&nbsp;ok</p>\n\n\n<p>Line 3</p>"
      expect(described_class.clean(raw)).to eq("Introduction\nLine 1\nLine & 2 ok\n\nLine 3")
    end
  end
end
