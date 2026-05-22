import * as cheerio from "cheerio";
import type { Element } from "domhandler";
import TurndownService from "turndown";

export interface QAPair {
  questionNumber: number;
  questionText: string;
  answerHtml: string;
}

export interface ExtractionResult {
  topicName: string;
  questions: QAPair[];
}

// Shared Turndown instance for HTML-to-Markdown conversion
const turndown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
});

// Custom rule: strip syntax-highlighted code blocks to plain pre/code
turndown.addRule("shikiCodeBlock", {
  filter: (node) => {
    if (node.nodeName === "PRE") {
      return node.classList.contains("shiki") || node.querySelector(".line") !== null;
    }
    return false;
  },
  replacement: (content, node) => {
    // Extract plain text from syntax-highlighted spans
    const el = node as HTMLElement;
    const codeText = el.textContent || "";
    const lang = el.getAttribute("data-ext") || "";
    return `\n\n\`\`\`${lang}\n${codeText.trim()}\n\`\`\`\n\n`;
  },
});

// Custom rule: clean up figures (remove images, keep captions)
turndown.addRule("figures", {
  filter: "figure",
  replacement: (content, node) => {
    const figcaption = (node as HTMLElement).querySelector("figcaption");
    if (figcaption && figcaption.textContent?.trim()) {
      return `\n> ${figcaption.textContent.trim()}\n\n`;
    }
    return "";
  },
});

/**
 * Extract interview Q&A pairs from decoded HTML.
 *
 * Strategy:
 * 1. Find the main content container (div with most h3 tags)
 * 2. Extract h3 tags as question boundaries
 * 3. Content between consecutive h3s = answer for the previous question
 * 4. Clean and convert answers to Markdown-like HTML
 */
export function extractQuestions(html: string): ExtractionResult {
  const $ = cheerio.load(html);

  // Determine topic name from page title
  const title = $("title").text().trim();
  const topicName = extractTopicName(title);

  // Find the main content container
  // Strategy: find the DOM element that contains the most <h3> tags
  let bestSelector = "body";
  let maxH3Count = 0;

  $("article, .theme-hope-content, .content, main, div").each((_, el) => {
    const h3Count = $(el).find("h3").length;
    if (h3Count > maxH3Count) {
      maxH3Count = h3Count;
      // Build a rough selector or use the element directly
      bestSelector = el.tagName;
    }
  });

  // Use the whole body if we can't find a better container
  const $container = maxH3Count > 0 ? $(bestSelector).first() : $("body");

  // Extract h3 headings as questions
  const questions: QAPair[] = [];
  let questionIndex = 0;

  $container.find("h3").each((_, h3El) => {
    const questionText = $(h3El).text().trim();
    if (!questionText) return;

    // Extract content between this h3 and the next h3 (or end of container)
    const answerElements: string[] = [];
    let current = h3El.nextSibling;

    while (current) {
      // Stop at the next h3
      if (current.type === "tag" && (current as Element).tagName?.toLowerCase() === "h3") {
        break;
      }

      if (current.type === "tag") {
        const tagName = (current as Element).tagName?.toLowerCase();
        // Skip navigation, sidebar, footer elements
        if (
          ["nav", "footer", "aside", "script", "style"].includes(tagName)
        ) {
          current = current.nextSibling;
          continue;
        }
        answerElements.push($.html(current as Element) || "");
      } else if (current.type === "text") {
        const text = $(current).text().trim();
        if (text) {
          answerElements.push(`<p>${text}</p>`);
        }
      }

      current = current.nextSibling;
    }

    const answerHtml = cleanAnswerHtml(answerElements.join("\n"));
    if (answerHtml.trim()) {
      questions.push({
        questionNumber: questionIndex,
        questionText,
        answerHtml,
      });
      questionIndex++;
    }
  });

  // If no questions found via h3, try other heading patterns
  if (questions.length === 0) {
    $container.find("h2, h4").each((_, hEl) => {
      const text = $(hEl).text().trim();
      if (text && text.length > 5) {
        questions.push({
          questionNumber: questions.length,
          questionText: text,
          answerHtml: "",
        });
      }
    });
  }

  return { topicName, questions };
}

/**
 * Extract a clean topic name from the page title.
 */
function extractTopicName(title: string): string {
  // Common patterns in Chinese tech interview pages:
  // "MySQL面试题：83道MySQL八股文..." -> "MySQL"
  // "Java面试题..." -> "Java"
  const cleanedTitle = title
    .replace(/面试题.*$/, "")     // Remove "面试题..." suffix
    .replace(/：.*$/, "")          // Remove Chinese colon content
    .replace(/:.*$/, "")           // Remove English colon content
    .replace(/\d+.*$/, "")        // Remove numbers
    .replace(/[，,].*$/, "")      // Remove comma-separated suffixes
    .trim();

  // If we have a short, meaningful name, use it
  if (cleanedTitle.length >= 2 && cleanedTitle.length <= 20) {
    return cleanedTitle;
  }

  // Fallback to the first few chars of the title
  return title.slice(0, 15).trim();
}

/**
 * Clean extracted answer HTML and convert to Markdown:
 * - Strip syntax highlighting from code blocks (keep plain code)
 * - Remove images, SVGs, navigation links
 * - Convert to clean Markdown for display
 */
function cleanAnswerHtml(html: string): string {
  const $answer = cheerio.load(`<div>${html}</div>`);

  // Remove images, SVGs, iframes, scripts, videos, audio
  $answer("img, svg, iframe, script, style, noscript, video, audio").remove();

  // Remove copy-code buttons and other UI chrome
  $answer(".vp-copy-code-button, button[aria-label]").remove();

  // Remove header anchor links (keep text)
  $answer("a.header-anchor").remove();

  // Remove internal navigation links
  $answer("a").each((_, el) => {
    const href = $answer(el).attr("href") || "";
    if (href.includes("#") || href.includes("javabetter") || href.includes("paicoding")) {
      const text = $answer(el).text();
      if (text.trim()) {
        $answer(el).replaceWith(text);
      } else {
        $answer(el).remove();
      }
    }
  });

  // Strip empty elements
  $answer("p, div, span").each((_, el) => {
    if (!$answer(el).text().trim() && $answer(el).find("img, pre, code, table").length === 0) {
      $answer(el).remove();
    }
  });

  const cleanedHtml = $answer("div").html() || "";

  if (cleanedHtml.trim()) {
    try {
      return turndown.turndown(cleanedHtml);
    } catch {
      return cleanedHtml;
    }
  }

  return cleanedHtml;
}

/**
 * Fallback: Use Claude to extract Q&A pairs from messy HTML.
 * Used when the DOM-based extraction produces poor results.
 */
export async function aiExtractQuestions(
  htmlContent: string
): Promise<ExtractionResult> {
  const { getAnthropicClient } = await import("./anthropic");
  const client = getAnthropicClient();
  if (!client) {
    throw new Error("ANTHROPIC_API_KEY not configured");
  }

  // Truncate to avoid token limits
  const truncated =
    htmlContent.length > 50000
      ? htmlContent.slice(0, 50000) + "..."
      : htmlContent;

  const response = await client.messages.create({
    model: "deepseek-v4-flash",
    max_tokens: 4096,
    system:
      "You are an HTML Q&A extractor. Extract all interview question-answer pairs from the provided HTML content. Return ONLY a JSON object with keys: topicName (string) and questions (array of {questionNumber, questionText, answerHtml}).",
    messages: [
      {
        role: "user",
        content: `Extract all interview question-answer pairs from this HTML:\n\n${truncated}`,
      },
    ],
  });

  // Parse the JSON response
  const text =
    "text" in response.content[0]
      ? (response.content[0] as { text: string }).text
      : "";
  try {
    // Extract JSON from the response (handle markdown code blocks)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    throw new Error("Failed to parse AI extraction response");
  }

  throw new Error("AI extraction did not return valid JSON");
}
