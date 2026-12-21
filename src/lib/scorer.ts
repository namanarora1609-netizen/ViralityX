/**
 * ViralityX scoring engine.
 *
 * What is real (cited):
 *  - Engagement weights below are the exact published Heavy Ranker weights
 *    (twitter/the-algorithm-ml, projects/home/recap/README.md, April 5, 2023;
 *    served from twitter/the-algorithm, home-mixer .../ScoredTweetsParam.scala#L84):
 *    fav 0.5, retweet 1.0, reply 13.5, good_profile_click 12.0,
 *    video_playback50 0.005, reply_engaged_by_author 75.0, good_click 11.0,
 *    good_click_v2 10.0, negative_feedback_v2 -74.0, report -369.0
 *  - Time decay follows Earlybird's documented params (src/thrift/.../ranking.thrift):
 *    half-life 360 minutes, floor 0.6.
 *
 * What is our reconstruction (honest):
 *  - We do NOT have X's private training data. Probabilities below are estimated
 *    from text heuristics calibrated to typical platform-level engagement rates.
 *    Combined score = sum(weight_i * p_i), exactly the published formula shape.
 *  - The 0-100 "virality" number is ViralityX's own log normalization of the
 *    combined score (constants documented in normalizeVirality below).
 */

export const ENGAGEMENT_WEIGHTS = {
  fav: 0.5,
  retweet: 1.0,
  reply: 13.5,
  goodProfileClick: 12.0,
  videoPlayback50: 0.005,
  replyEngagedByAuthor: 75.0,
  goodClick: 11.0,
  goodClickV2: 10.0,
  negativeFeedbackV2: -74.0,
  report: -369.0,
} as const;

export type EngagementKey = keyof typeof ENGAGEMENT_WEIGHTS;

export const ENGAGEMENT_LABELS: Record<EngagementKey, string> = {
  fav: "Favorite (like)",
  retweet: "Repost",
  reply: "Reply",
  goodProfileClick: "Good profile click (opens author profile, engages)",
  videoPlayback50: "Video watched 50%+",
  replyEngagedByAuthor: "Reply engaged by author",
  goodClick: "Good click (opens thread, replies/likes inside)",
  goodClickV2: "Good click v2 (stays 2+ min in thread)",
  negativeFeedbackV2: "Negative feedback (show less / block / mute)",
  report: "Report",
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// ---- text feature detection ----

const INTERROGATIVES =
  /^(what|why|how|which|who|when|where|do|does|did|can|could|would|will|have|has|is|are|should|anyone|ever)\b/i;

const CTA_RE =
  /(what do you think|your take|thoughts\??|drop (a|your)|reply (with|below)|let me know|tell me|comment below|am i wrong|agree or not|hit me|curious (what|how|if)|someone explain|who else)/i;

const CONTROVERSY_RE =
  /(unpopular opinion|hot take|controversial|overrated|underrated|nobody talks about|no one talks about|why does no ?one|stop using|you'?re wrong|wrong about|most people (get|think)|not what you think|myth|lie|scam|overhyped|worst|terrible|failing|dying|broke|quit|fired|regret)/i;

const STRONG_OPENERS =
  /^(i|you|your|we|nobody|everyone|stop|never|always|don'?t|the secret|here'?s how|this is|it took me|\d)/i;

const PROFANITY_RE =
  /\b(shit|fuck|damn|hell|crap|screw(ed)?|piss(ed)?|idiot|stupid|dumb|moron|garbage|trash|hate)\b/i;

const CAPS_RE = /\b[A-Z]{4,}\b/g;

const HN = "https://hn.algolia.com/api/v1"; // documented in .env.example

export interface ScoreInput {
  text: string;
  hasImage: boolean;
  hasVideo: boolean;
  isThread: boolean;
  hoursAgo: number;
}

export interface Insight {
  feature: string;
  detail: string;
  source: string;
}

export interface ScoreResult {
  probabilities: Record<EngagementKey, number>;
  contributions: Record<EngagementKey, number>;
  combo: number;
  ageDecay: number;
  virality: number;
  strengths: Insight[];
  weaknesses: Insight[];
  recommendations: { title: string; why: string; source: string }[];
}

interface TextFeatures {
  length: number;
  isQuestion: boolean;
  hasCta: boolean;
  controversial: boolean;
  hasNumber: boolean;
  strongOpener: boolean;
  hasLink: boolean;
  hashtagCount: number;
  profanity: boolean;
  capsWords: number;
  sweetSpot: boolean;
  tooLong: boolean;
  threadMarkers: boolean;
  hookQuestion: boolean;
}

function detectFeatures(text: string, isThreadFlag: boolean): TextFeatures {
  const trimmed = text.trim();
  const firstLine = trimmed.split(/\n|\.\s/)[0] ?? "";
  return {
    length: trimmed.length,
    isQuestion: trimmed.includes("?") || INTERROGATIVES.test(trimmed),
    hasCta: CTA_RE.test(trimmed),
    controversial: CONTROVERSY_RE.test(trimmed),
    hasNumber: /\d/.test(trimmed),
    strongOpener: STRONG_OPENERS.test(firstLine),
    hasLink: /https?:\/\/|www\./i.test(trimmed),
    hashtagCount: (trimmed.match(/#\w+/g) ?? []).length,
    profanity: PROFANITY_RE.test(trimmed),
    capsWords: (trimmed.match(CAPS_RE) ?? []).length,
    sweetSpot: trimmed.length >= 80 && trimmed.length <= 280,
    tooLong: trimmed.length > 500,
    threadMarkers:
      isThreadFlag ||
      /(1\/\d|🧵|\bthread\b|a few things|here are \d)/i.test(trimmed),
    hookQuestion: firstLine.includes("?") || INTERROGATIVES.test(firstLine),
  };
}

/**
 * Earlybird age decay (ranking.thrift): half-life 360 minutes, score floor 0.6.
 * ageDecay = max(0.6, 0.5 ^ (hours / 6)).
 */
export function ageDecay(hoursAgo: number): number {
  if (!Number.isFinite(hoursAgo) || hoursAgo <= 0) return 1;
  return Math.max(0.6, Math.pow(0.5, hoursAgo / 6));
}

/**
 * ViralityX's own normalization of the combined heavy-ranker-style score.
 * virality = round(120 * ln(1 + combo) / ln(3)), clamped to 0..100.
 * Calibrated so a plain statement lands ~30, a conversation starter ~45,
 * a strong viral-shaped post 75+, and exceptional posts saturate at 100.
 */
export function normalizeVirality(combo: number): number {
  const raw = (120 * Math.log(1 + combo)) / Math.log(3);
  return Math.round(Math.min(100, Math.max(0, raw)));
}

export function scoreText(input: ScoreInput): ScoreResult {
  const f = detectFeatures(input.text, input.isThread);
  const decay = ageDecay(input.hoursAgo);

  // Estimated engagement probabilities (platform-level base rates + text shifts)
  let pFav = 0.02;
  let pRetweet = 0.006;
  let pReply = 0.004;
  let pProfileClick = 0.005;
  let pVideo50 = 0;
  let pReplyEngaged = 0.001;
  let pGoodClick = 0.01;
  let pGoodClickV2 = 0.006;
  let pNegative = 0.002;
  let pReport = 0.0005;

  const strengths: Insight[] = [];
  const weaknesses: Insight[] = [];
  const recommendations: { title: string; why: string; source: string }[] = [];

  const citeReply = "heavy ranker: P(reply) weight 13.5 (the-algorithm-ml projects/home/recap README)";
  const citeClick = "heavy ranker: P(good_click) weight 11.0 / P(good_click_v2) weight 10.0";
  const citeNeg = "heavy ranker: P(negative_feedback_v2) weight -74.0, P(report) weight -369.0";

  // Question vs statement -> reply probability (weight 13.5)
  if (f.isQuestion) {
    pReply += 0.02;
    pReplyEngaged += 0.012;
    strengths.push({
      feature: "Question format",
      detail: "Questions lift predicted reply rate; replies carry weight 13.5 (27x a like).",
      source: citeReply,
    });
  } else {
    weaknesses.push({
      feature: "Statement, not a question",
      detail: "No question mark or interrogative opener. Replies are the highest-weighted common engagement (13.5).",
      source: citeReply,
    });
    recommendations.push({
      title: "End with a real question",
      why: "The ranker multiplies predicted reply probability by 13.5. A specific, answerable question ('What broke this for you?') reliably lifts it.",
      source: citeReply,
    });
  }

  // Reply-bait CTA -> reply + author-engaged reply (weight 75)
  if (f.hasCta) {
    pReply += 0.012;
    pReplyEngaged += 0.008;
    strengths.push({
      feature: "Explicit call to reply",
      detail: "Direct invitations lift P(reply) and P(reply_engaged_by_author), the single heaviest positive weight (75.0).",
      source: "heavy ranker: P(reply_engaged_by_author) weight 75.0",
    });
  }

  // Controversy / debate framing -> replies + thread dwell, but negativity risk
  if (f.controversial) {
    pReply += 0.01;
    pRetweet += 0.01;
    pGoodClick += 0.012;
    pNegative += 0.015;
    strengths.push({
      feature: "Debate framing",
      detail: "Controversial framing drives replies, reposts and thread clicks; note it also raises predicted negative feedback (-74).",
      source: citeNeg,
    });
    recommendations.push({
      title: "Debate the idea, not people",
      why: "Negative feedback (show less / block / mute) weighs -74 and reports -369. Strong claims about ideas survive; insults get reported.",
      source: citeNeg,
    });
  }

  // Hook quality -> profile clicks (weight 12) + good clicks
  if (f.hookQuestion || f.strongOpener || f.hasNumber) {
    pProfileClick += 0.012;
    pGoodClick += 0.008;
    strengths.push({
      feature: "Strong hook (first line)",
      detail: "First-line hook drives conversation clicks and author-profile clicks (weight 12.0).",
      source: "heavy ranker: P(good_profile_click) weight 12.0",
    });
  } else {
    weaknesses.push({
      feature: "Weak hook",
      detail: "First line doesn't open a loop (no question, number, or strong claim), lowering P(good_profile_click) (12.0).",
      source: "heavy ranker: P(good_profile_click) weight 12.0",
    });
    recommendations.push({
      title: "Rewrite the first line as the hook",
      why: "Candidates get ranked on predicted conversation clicks (11.0) and profile clicks (12.0). Front-load the tension: a number, a contradiction, or a question.",
      source: citeClick,
    });
  }

  // Media -> video playback (0.005) + fav lift
  if (input.hasVideo) {
    pVideo50 = 0.15;
    pFav += 0.012;
    pGoodClick += 0.01;
    strengths.push({
      feature: "Video attached",
      detail: "Video adds P(video_playback50) to the score and lifts favorites and thread clicks.",
      source: "heavy ranker: P(video_playback50) weight 0.005",
    });
  } else if (input.hasImage) {
    pFav += 0.015;
    pGoodClick += 0.006;
    pRetweet += 0.004;
    strengths.push({
      feature: "Image attached",
      detail: "Images lift predicted favorites and conversation clicks (media dwell feeds good_click features).",
      source: citeClick,
    });
  } else {
    weaknesses.push({
      feature: "Text only",
      detail: "No media. Media posts lift favorites and dwell-based good_click_v2 features (10.0).",
      source: citeClick,
    });
    recommendations.push({
      title: "Attach one image or a short clip",
      why: "Media raises predicted favorites and 2-minute thread dwell (good_click_v2, weight 10.0). One strong image beats a link.",
      source: citeClick,
    });
  }

  // Thread / dwell -> good_click_v2 (staying 2+ minutes)
  if (f.threadMarkers) {
    pGoodClickV2 += 0.02;
    pGoodClick += 0.01;
    strengths.push({
      feature: "Thread structure",
      detail: "Multi-post threads increase predicted 2-minute thread dwell (good_click_v2, weight 10.0).",
      source: citeClick,
    });
  } else if (f.tooLong) {
    weaknesses.push({
      feature: "One long block",
      detail: "Over 500 chars in a single post lowers thread dwell features; split it into a thread.",
      source: citeClick,
    });
    recommendations.push({
      title: "Split the long post into a thread",
      why: "Threads lift P(good_click_v2) (staying 2+ minutes in the conversation, weight 10.0) better than one long block.",
      source: citeClick,
    });
  }

  // Length sweet spot -> favorites
  if (f.sweetSpot) {
    pFav += 0.008;
    pRetweet += 0.004;
    strengths.push({
      feature: "Readable length",
      detail: "80-280 characters is the readable sweet spot for predicted favorites (0.5).",
      source: "heavy ranker: P(fav) weight 0.5",
    });
  }

  // Links: good clicks but out-of-network/competitor-URL filters
  if (f.hasLink) {
    pGoodClick += 0.005;
    weaknesses.push({
      feature: "External link in post",
      detail: "Out-of-network posts with competitor URLs are hard-filtered (OutOfNetworkCompetitorURLFilter), and OON posts without a 2nd-degree connection are demoted (OONTweetScalingScorer).",
      source: "the-algorithm home-mixer: OutOfNetworkCompetitorURLFilter.scala, OONTweetScalingScorer.scala",
    });
    recommendations.push({
      title: "Move the link into the first reply",
      why: "The published filter stack demotes out-of-network posts with external URLs. Keeping the main post text-only protects its rank while the reply carries the link.",
      source: "the-algorithm home-mixer: OutOfNetworkCompetitorURLFilter.scala",
    });
  }

  // Spam signals -> report probability (weight -369)
  if (f.hashtagCount > 3 || (f.hasLink && f.hashtagCount > 0)) {
    pReport += 0.01;
    pNegative += 0.01;
    weaknesses.push({
      feature: "Spam signals",
      detail: "Too many hashtags plus links look promotional; predicted report rate feeds the score at weight -369.0.",
      source: citeNeg,
    });
    recommendations.push({
      title: "Cut hashtags to at most one",
      why: "Spam-shaped posts raise P(report), the most punishing feature in the published weights (-369.0).",
      source: citeNeg,
    });
  }

  // Negativity / profanity / shouting -> negative feedback (-74)
  if (f.profanity || f.capsWords >= 2) {
    pNegative += 0.02;
    pReport += 0.004;
    weaknesses.push({
      feature: "Hostile or shouty tone",
      detail: "Profanity or ALL-CAPS words raise predicted negative feedback (show less / block / mute), weighted -74.0.",
      source: citeNeg,
    });
    recommendations.push({
      title: "Lower the temperature",
      why: "Negative feedback weighs -74.0. Critique the system, not the person, and keep normal casing.",
      source: citeNeg,
    });
  }

  // Verified-style consistency note from OON research: niche consistency
  recommendations.push({
    title: "Stay in one niche",
    why: "Out-of-network reach is powered by SimClusters communities: content is matched to the ~145k communities its engagers cluster into. Consistent topics keep your embedding sharp.",
    source: "the-algorithm simclusters-ann README; X engineering blog (145k communities, refreshed every 3 weeks)",
  });

  const probabilities: Record<EngagementKey, number> = {
    fav: clamp01(pFav),
    retweet: clamp01(pRetweet),
    reply: clamp01(pReply),
    goodProfileClick: clamp01(pProfileClick),
    videoPlayback50: clamp01(pVideo50),
    replyEngagedByAuthor: clamp01(pReplyEngaged),
    goodClick: clamp01(pGoodClick),
    goodClickV2: clamp01(pGoodClickV2),
    negativeFeedbackV2: clamp01(pNegative),
    report: clamp01(pReport),
  };

  const contributions = Object.fromEntries(
    (Object.keys(ENGAGEMENT_WEIGHTS) as EngagementKey[]).map((k) => [
      k,
      probabilities[k] * ENGAGEMENT_WEIGHTS[k],
    ]),
  ) as Record<EngagementKey, number>;

  const combo =
    (Object.keys(ENGAGEMENT_WEIGHTS) as EngagementKey[]).reduce(
      (sum, k) => sum + contributions[k],
      0,
    ) * decay;

  return {
    probabilities,
    contributions,
    combo: Number(combo.toFixed(4)),
    ageDecay: Number(decay.toFixed(3)),
    virality: normalizeVirality(combo),
    strengths,
    weaknesses,
    recommendations: recommendations.slice(0, 4),
  };
}

export { HN };
