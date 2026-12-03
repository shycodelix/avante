import { describe, expect, it } from "vitest";

import { articleImage } from "@/lib/images";
import { newsArticleJsonLd } from "@/lib/structured-data";
import { SITE_URL } from "@/lib/site";
import type { Article } from "@/lib/types";

const article: Article = {
  id: "a-test",
  slug: "test-story",
  title: "A test story",
  dek: "One sentence about why it matters.",
  category: "news",
  titleIds: ["league-of-legends"],
  tags: ["LCP", "AVT"],
  author: { name: "Marta Vilela", role: "Editor-in-chief" },
  publishedAt: "2026-11-22T18:40:00.000Z",
  readMinutes: 3,
  blocks: [
    { paragraphs: ["first paragraph of the story", "second one"] },
    { heading: "A heading", paragraphs: ["third"] },
  ],
};

const schema = newsArticleJsonLd(article);

describe("newsArticleJsonLd", () => {
  it("describes the canonical URL and the same image as the share card", () => {
    expect(schema.url).toBe(`${SITE_URL}/news/test-story`);
    expect(schema.image).toEqual([`${SITE_URL}${articleImage(article).src}`]);
    expect(schema.thumbnailUrl).toBe(`${SITE_URL}${articleImage(article).src}`);
  });

  it("links the author and publisher to the organization node", () => {
    const organization = `${SITE_URL}/#organization`;

    expect(schema.author["@type"]).toBe("Person");
    expect(schema.author.worksFor["@id"]).toBe(organization);
    expect(schema.publisher["@id"]).toBe(organization);
    expect(schema.author["@id"]).toBe(`${SITE_URL}/#author-marta-vilela`);
  });

  it("reports word count, free access and the speakable target", () => {
    // "first paragraph of the story" (5) + "second one" (2) + "A heading" (2) + "third" (1)
    expect(schema.wordCount).toBe(10);
    expect(schema.isAccessibleForFree).toBe(true);
    expect(schema.speakable["@type"]).toBe("SpeakableSpecification");
    expect(schema.speakable.cssSelector).toContain("h1");
  });

  it("keeps keywords and section aligned with the story", () => {
    expect(schema.articleSection).toBe("news");
    expect(schema.keywords).toBe("LCP, AVT");
  });
});
