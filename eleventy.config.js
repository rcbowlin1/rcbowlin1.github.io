module.exports = function (eleventyConfig) {
  // Copy CSS and images straight through to the built site.
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/img");
  eleventyConfig.addPassthroughCopy("src/ryan-bowlin-resume.pdf");
  eleventyConfig.addPassthroughCopy("src/ryan-bowlin-mcp.py");
  eleventyConfig.addPassthroughCopy("src/personal-site-template.zip");

  // The Ledger (browser game): ship the folder byte for byte. The ignore keeps
  // Eleventy from treating the game's own .html/.md files as site templates.
  // To add missions, replace src/work/the-ledger/play/ and nothing else.
  eleventyConfig.ignores.add("src/work/the-ledger/play/**");
  eleventyConfig.addPassthroughCopy("src/work/the-ledger/play", { dot: true });

  // Sail the Bay (browser game): same rule, served byte for byte.
  eleventyConfig.ignores.add("src/work/sail-the-bay/**");
  eleventyConfig.addPassthroughCopy("src/work/sail-the-bay", { dot: true });

  // Human-readable dates for posts (e.g., "September 22, 2026").
  eleventyConfig.addFilter("readableDate", (value) => {
    return new Date(value).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
  });

  // Machine-sortable date (YYYY-MM-DD) for client-side sorting.
  eleventyConfig.addFilter("isoDate", (value) => {
    return new Date(value).toISOString().slice(0, 10);
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      output: "_site",
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
};
