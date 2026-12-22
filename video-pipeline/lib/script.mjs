import fs from "node:fs";
import { log } from "./util.mjs";

/**
 * A script is: { hook, body: [sentences], cta, caption, hashtags: [], extras: {} }
 * The voiceover reads hook, then body, then cta.
 */

const sentences = (text) =>
  text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

const endStop = (s) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const tag = (s) => `#${s.replace(/^#/, "").replace(/[^A-Za-z0-9]/g, "")}`;

const contactLine = (brand) =>
  [brand.phone && `Call ${brand.phone}`, brand.website && `visit ${brand.website}`].filter(Boolean).join(" or ");

const defaultCta = (brand) => endStop(brand.callToAction);

const defaultSocial = (brand, script) => {
  const caption = [script.hook, script.body[0], `${brand.callToAction} ${[brand.phone, brand.website].filter(Boolean).join(" | ")}`]
    .filter(Boolean)
    .join(" ")
    .trim();
  const tags = [...brand.hashtags, brand.name, "ShopLocal", "SmallBusiness", "SupportLocal"].map(tag);
  return { caption, hashtags: [...new Set(tags)].slice(0, 8) };
};

/** Turns a script you wrote (plain text, or a JSON file from a previous run) into the script shape. */
export const scriptFromText = (input, brand, extras = {}) => {
  let text = input;
  if (fs.existsSync(input) && fs.statSync(input).isFile()) {
    text = fs.readFileSync(input, "utf8");
    if (input.endsWith(".json")) {
      const json = JSON.parse(text);
      const script = { hook: json.hook, body: json.body || [], cta: json.cta || defaultCta(brand), extras: { ...json.extras, ...extras } };
      return { ...script, ...defaultSocial(brand, script), ...(json.caption ? { caption: json.caption } : {}), ...(json.hashtags ? { hashtags: json.hashtags } : {}) };
    }
  }
  const parts = sentences(text);
  if (parts.length === 0) throw new Error("The script is empty.");
  const hook = parts[0];
  // With three or more sentences the last one is treated as the call to action.
  const cta = parts.length >= 3 ? parts[parts.length - 1] : defaultCta(brand);
  const body = parts.length >= 3 ? parts.slice(1, -1) : parts.slice(1);
  const script = { hook, body, cta, extras };
  return { ...script, ...defaultSocial(brand, script) };
};

/** Testimonials are never written by AI. They must be a real customer's words. */
export const testimonialScript = (brand, extras) => {
  if (!extras.quote) {
    throw new Error(
      'The testimonial template needs a real customer quote. Add --quote "What they said" --author "First name L."\n' +
        "  (This tool will not invent reviews. Fake testimonials break FTC rules and platform policies.)",
    );
  }
  const parts = sentences(extras.quote);
  const script = { hook: parts[0], body: parts.slice(1), cta: defaultCta(brand), extras };
  const social = defaultSocial(brand, script);
  return { ...script, ...social, caption: `"${extras.quote.trim()}" ${extras.author ? `- ${extras.author}` : ""}\n${brand.callToAction} ${[brand.phone, brand.website].filter(Boolean).join(" | ")}`.trim() };
};

/** Evergreen reads straight from brand.json, so it needs no AI and no topic. */
const evergreenScript = (brand, topic) => {
  const body = [];
  if (topic) body.push(endStop(capitalize(topic)));
  for (const h of brand.hours.slice(0, 4)) {
    body.push(/closed/i.test(h.hours) ? `Closed ${h.days}.` : `Open ${h.days}, ${h.hours}.`);
  }
  if (brand.address) body.push(`Find us at ${brand.address}.`);
  if (body.length === 0) body.push("Here is how to reach us.");
  const contact = contactLine(brand);
  const script = { hook: `Looking for ${brand.name}?`, body, cta: contact ? `${contact}.` : defaultCta(brand), extras: {} };
  return { ...script, ...defaultSocial(brand, script) };
};

/** Basic fill-in-the-blanks script, used when no AI credentials are available. */
const offlineScript = (brand, template, topic, extras) => {
  const t = endStop(capitalize(topic));
  const script =
    template === "spotlight"
      ? { hook: `Meet ${extras.title || brand.name}.`, body: [t, brand.tagline && endStop(brand.tagline)].filter(Boolean), cta: defaultCta(brand), extras }
      : { hook: t, body: [`That's the latest from ${brand.name}.`, brand.tagline && endStop(brand.tagline), "We would love to see you."].filter(Boolean), cta: defaultCta(brand), extras };
  return { ...script, ...defaultSocial(brand, script) };
};

const SYSTEM = `You write voiceover scripts for vertical marketing shorts (Reels, YouTube Shorts, TikTok) for small local businesses.

How the script is used: a voice actor reads the hook, then each body line, then the call to action. The hook also appears as large on-screen text. Captions are generated from the words.

Rules that matter:
- Only state facts given to you in the business details or the topic. Never invent prices, discounts, dates, awards, statistics, guarantees, reviews or customer quotes. A small business owner will be held to whatever the video promises.
- Write for the ear: short plain sentences, contractions, no emojis, no hashtags, no symbols, nothing a voice would stumble on. Write phone numbers and web addresses only in the caption, not the script, unless the topic asks for them.
- The hook is one sentence of 8 words or fewer that would stop a local person scrolling.
- The whole script (hook + body + call to action) should be 40 to 55 words, which reads in about 15 to 20 seconds. Body is 2 to 4 short sentences.
- The call to action is one short sentence built on the business's own call to action.
- The caption is 1 to 2 friendly sentences plus the call to action and contact details, ready to paste under the post.
- Give 5 to 8 hashtags without the # sign: a mix of local, industry and topic tags.`;

/** Writes a script from a topic. Uses Claude if credentials are set up, otherwise a basic fill-in. */
export const writeScript = async ({ brand, template, topic, extras = {} }) => {
  if (template === "testimonial") return testimonialScript(brand, extras);
  if (template === "evergreen") return evergreenScript(brand, topic);
  if (!topic) throw new Error('Give me something to work with: --topic "what this short is about" or --script "the exact words".');

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const { z } = await import("zod");
    const { zodOutputFormat } = await import("@anthropic-ai/sdk/helpers/zod");
    const Schema = z.object({
      hook: z.string(),
      body: z.array(z.string()),
      cta: z.string(),
      caption: z.string(),
      hashtags: z.array(z.string()),
    });
    const client = new Anthropic();
    const details = { ...brand, colors: undefined, font: undefined, fontFile: undefined, logo: undefined, voiceId: undefined };
    const response = await client.messages.parse({
      model: process.env.SCRIPT_MODEL || "claude-opus-5-6",
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { effort: "low", format: zodOutputFormat(Schema) },
      messages: [
        {
          role: "user",
          content:
            `Template: ${template}${template === "spotlight" && extras.title ? ` (featuring: ${extras.title}${extras.subtitle ? `, ${extras.subtitle}` : ""})` : ""}\n` +
            `Topic: ${topic}\n\nBusiness details:\n${JSON.stringify(details, null, 2)}`,
        },
      ],
    });
    if (response.stop_reason !== "end_turn" || !response.parsed_output) throw new Error(`no usable script (${response.stop_reason})`);
    const out = response.parsed_output;
    log("Script written by Claude.");
    return { hook: endStop(out.hook), body: out.body.map(endStop), cta: endStop(out.cta), caption: out.caption, hashtags: out.hashtags.map(tag), extras };
  } catch (err) {
    const reason = /api[_ ]?key|auth|credential|401/i.test(err.message) ? "no Claude API credentials found" : err.message;
    log(`Using a basic fill-in script (${reason}).`);
    log('For a better one, pass your own words with --script "..." or add ANTHROPIC_API_KEY to .env.');
    return offlineScript(brand, template, topic, extras);
  }
};

export const narration = (script) => [script.hook, ...script.body, script.cta].filter(Boolean).join(" ");
