# How X's recommendation algorithm ranks posts — ViralityX research summary

Compiled 2026-12-21 from the open-source repos and X's engineering blog. Every claim is cited.
This is the knowledge core behind ViralityX's explainers and scoring engine.

Primary sources:
- Repo: https://github.com/twitter/the-algorithm (open-sourced March 31, 2023)
- ML repo: https://github.com/twitter/the-algorithm-ml
- X engineering blog: "Twitter's Recommendation Algorithm" (blog.x.com/engineering, March 2023)
- Detailed third-party analysis: https://blog.reachsumit.com/posts/2023/04/the-twitter-ml-algo/

## 1. The funnel

~500M posts/day → candidate sourcing → ~1,500 candidates per user (~50% in-network,
~50% out-of-network) → light ranking (Earlybird) → Heavy Ranker neural scoring →
filtering/heuristics → mixing → For You feed.

## 2. Candidate sourcing

- **In-network — RealGraph**: directed weighted user graph; edge features (recency of
  interaction, engagement stats) + node features (weekly retweets, followers, follow-graph
  PageRank = "TweepCred", src/scala/com/twitter/graph/batch/job/tweepcred). Logistic regression
  predicts near-future engagement probability per followed account. Graph rebuilt daily.
  Cite: the-algorithm src/scala/com/twitter/recos/user_tweet_graph/README.md; Kamath et al. 2014.
- **GraphJet / UTEG (~15% of feed)**: in-memory rolling-window user–tweet bipartite graph;
  SALSA random walks from recent engagements; "circle of trust" (personalized PageRank) seed set
  for cold users. Cite: recos/user_tweet_entity_graph/README.md; GraphJet (VLDB 2016).
- **SimClusters (majority of OON)**: sparse binary factorization (SBF) over the user-user follow
  graph → ~145,000 overlapping communities, refreshed every 3 weeks. Post embedding = time-decayed
  average of engagers' community memberships. Retrieval = highest dot-product posts per community
  + ANN (approximate cosine similarity). Cite: simclusters_v2 README, simclusters-ann README,
  Satuluri et al. KDD 2020, X engineering blog.
- **TwHIN**: contrastively-trained heterogeneous-graph embeddings for users/posts/ads; used for
  candidate generation and as ranking features. Cite: the-algorithm-ml/projects/twhin; TwHIN KDD 2022.
- **FRS**: follow-recommendation-service also surfaces recommended accounts' posts.
- **Light ranker**: logistic regression inside the Earlybird real-time search index trims
  candidates before the heavy model. Cite: deepbird/projects/timelines/scripts/models/earlybird.

## 3. Heavy Ranker (the scoring core)

Parallel MaskNet (~48M params) outputs 10 engagement probabilities for the viewer:
fav, retweet, reply, good_profile_click, video_playback50, reply_engaged_by_author, good_click,
good_click_v2 (2-min thread dwell), negative_feedback_v2, report.

Final score = Σ weight_i × P(engagement_i). Published weights (April 5, 2023;
the-algorithm-ml projects/home/recap README; served via the-algorithm
home-mixer .../scored_tweets/param/ScoredTweetsParam.scala#L84):

| Output | Weight |
|---|---|
| fav | 0.5 |
| retweet | 1.0 |
| reply | 13.5 |
| good_profile_click | 12.0 |
| video_playback50 | 0.005 |
| reply_engaged_by_author | 75.0 |
| good_click | 11.0 |
| good_click_v2 | 10.0 |
| negative_feedback_v2 | −74.0 |
| report | −369.0 |

Interpretation: replies worth 27× likes; author-engaged replies are the heaviest positive signal
(75.0); negative feedback (−74) and reports (−369) dwarf all positives — the objective is
long-term conversation quality, not applause.

## 4. Time decay (log-time behavior)

Earlybird ranking params (src/thrift/com/twitter/search/common/ranking/ranking.thrift):
age-decay slope 0.003, half-life 360 minutes ("age, in minutes, where the age score is half of the
latest tweet"), floor 0.6. Engagement features are log-scaled in the earlybird feature config.
ViralityX interactive formula uses: engagement = Σ w·log(1+count) with published relative weights;
decay = max(0.6, 0.5^(hours/6)). (Teaching reconstruction; production predicts probabilities.)

## 5. Filtering & heuristics (all in the-algorithm/home-mixer unless noted)

- visibilitylib: hard filters for spam/legal/quality; blocked/muted authors removed.
- OutOfNetworkCompetitorURLFilter: removes OON posts with competitor URLs.
- OONTweetScalingScorer: scales down OON posts without a second-degree connection.
- DiversityDiscountProvider: penalty for consecutive posts by one author.
- FeedbackFatigueScorer: downranks authors/audiences you've negatively reacted to.
- Blue verified boost: ×4.0 in-network, ×2.0 out-of-network (HomeGlobalParams.scala#L89, Apr 2023).
- Home Mixer blends ads/promos/follow-recs last.

## 6. The 2026 xai-org/x-algorithm repo (context)

X later open-sourced a rewritten Rust/Python pipeline (Home Mixer, Thunder in-network store,
Phoenix two-tower retrieval + Grok-transformer ranking). Weight table published in third-party
analyses differs (reply 0.3, follow 4.0, block −3.0, report −5.0), so weights are release-specific.
ViralityX cites the 2023 twitter/the-algorithm weights as the canonical public reference.

## 7. ViralityX mappings (our reconstruction, labeled as such)

- Question/CTA text → P(reply) (13.5) and P(reply_engaged_by_author) (75.0)
- Controversy framing → P(reply), P(good_click); also raises P(negative_feedback_v2) (−74)
- Strong first-line hook → P(good_profile_click) (12.0), P(good_click) (11.0)
- Media → P(video_playback50) (0.005), P(fav), P(good_click_v2) (10.0)
- Threads → P(good_click_v2) (2-min dwell, 10.0)
- External links → OON competitor-URL/second-degree demotion risk
- Hashtag/link spam, profanity, ALL-CAPS → P(report) (−369), P(negative_feedback_v2) (−74)
- Age → Earlybird decay (half-life 360 min, floor 0.6)
