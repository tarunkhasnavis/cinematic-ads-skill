# Exporting for X and Meta ads

Verified against the official pages linked below on **December 1, 2026**. These are public-document checks, not completed uploads or account-specific eligibility tests. Recheck the selected placement and its upload preview before a campaign launches.

## Practical presets for this skill

These are convenient production targets, not universal platform requirements or the platforms' highest recommended resolutions.

| Preset | Canvas | Frame rate | Intended use |
| --- | --- | --- | --- |
| X square | 1080 × 1080, 1:1 | 30 fps, constant | Square video creative; preview the selected X placement |
| Meta feed | 1080 × 1350, 4:5 | 30 fps, constant | A portrait Feed version, especially Facebook Feed; check Instagram Feed separately |
| Meta vertical | 1080 × 1920, 9:16 | 30 fps, constant | Reels and Stories versions, with placement overlays checked |

Duration comes from the authored page, not the preset. The included example runs for 12 seconds (360 frames at 30 fps).

Render each layout at its intended aspect ratio. Recompose headings, product imagery and qualifications; stretching or automatically cropping a square master is not a substitute for checking the vertical composition. Higher-resolution masters are useful when the current guide recommends them and the source assets support them.

Use **MP4 with H.264**, progressive scan, square pixels and a constant frame rate. This skill's practical pixel format is **8-bit `yuv420p`**; it implements ordinary 4:2:0 output and is an encoder choice, not a claimed Meta pixel-format mandate. Keep the final video opaque. Frame rate and aspect ratio must be properties of the encoded file, not only the browser preview.

If the creative has authorized audio, use **AAC-LC stereo, at least 128 kbps**; 48 kHz is a practical project setting. Meta explicitly calls sound optional, while recommending it, particularly for Reels. X specifies AAC-LC but the inspected page does not establish that every video needs an audio track. **A silent AAC track is not a verified universal requirement.** If a particular uploader requires one, add it as an account/placement compatibility fix and record that test. Silence also does not satisfy the creative recommendation to use meaningful audio. [Meta Reels specifications](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-reels), [X specifications](https://help.x.com/en/business-and-advertising/creative-ad-specifications).

## Verified limits and recommendations

### X

X's current Video Ads page lists MP4/MOV, a **1 GB maximum**, and recommends keeping files **under 30 MB**. It recommends **15 seconds or less**; the standard supported maximum is **2 minutes 20 seconds**. Longer access is available to selected advertisers through X, not a default this skill assumes. The page recommends H.264 Baseline/Main/High with 4:2:0, AAC-LC, and 29.97/30 fps; it supports up to 60 fps. Its 1080p bitrate recommendation is 6–10 Mbps. The standalone square recommendation is **1200 × 1200**; 1080 × 1080 also appears in its supported aspect-ratio examples. [X Ads creative specifications](https://help.x.com/en/business-and-advertising/creative-ad-specifications).

X’s paid-ad policy excludes hashtags and URLs from ad text; set the URL as the ad destination instead. This rule concerns paid ads, not a blanket ban on links in an organic article announcement. [X Quality Policy](https://help.x.com/en/business-and-advertising/quality-policy).

The 1080-square preset is therefore this project's choice, not X's standalone square recommendation. For the immersive Media Viewer, X recommends 9:16; it says square can run there but is not ideal. Use a separately composed vertical version when that is the intended surface. [X Vertical Video Ads](https://business.x.com/en/products/vertical-video-ads).

### Meta: read the placement row

The inspected pages distinguish **design recommendations** from **technical requirements**. The following resolutions are recommendations, not minimums. All six pages list a **4 GB file maximum**. MP4/MOV is the shared video-container choice; some pages also accept GIF, but Instagram Reels does not list it.

| Placement and exact source | Current recommended shape/resolution | Published duration limit or behavior |
| --- | --- | --- |
| [Facebook Feed](https://business-auth.facebook.com/business/ads-guide/update/video/facebook-feed) | 4:5; 1440 × 1800 | 1 second–241 minutes |
| [Instagram Feed](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-feed) | 9:16; 1080 × 1920 | 1 second–60 minutes |
| [Instagram Reels](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-reels) | 9:16; 1440 × 2560 | Up to 15 minutes |
| [Facebook Reels](https://business-auth.facebook.com/business/ads-guide/update/video/facebook-facebook-reels) | 9:16; 1440 × 2560 | Page lists no maximum duration; the file-size limit still applies |
| [Instagram Stories](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-story) | 9:16; 1440 × 2560 | 1 second–60 minutes; videos under 16 seconds play in full, while longer videos may be split into cards |
| [Facebook Stories — Engagement/Messenger page](https://business-auth.facebook.com/business/ads-guide/update/video/facebook-story/outcome-engagement/messenger) | 9:16; 1440 × 2560 | 1 second–3 minutes; videos over 15 seconds are split into cards |

The practical 1080-wide files exceed the inspected technical minimums: Facebook Feed lists 120 × 120 pixels, and Instagram Reels lists a minimum width of 250 pixels for clips under 30 seconds. This is a dimension check, not an upload test. Their higher design recommendations remain useful targets when producing final campaign assets. [Feed requirements](https://business-auth.facebook.com/business/ads-guide/update/video/facebook-feed), [Reels requirements](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-reels).

The Facebook Feed, Reels and Stories pages recommend H.264, fixed frame rate, square pixels, progressive scan and stereo AAC at 128 kbps or more. They also warn against edit lists or special container boxes; the exporter should avoid unnecessary container complexity and its processed upload must still be inspected. [Facebook Feed encoding guidance](https://business-auth.facebook.com/business/ads-guide/update/video/facebook-feed).

Do not describe 4:5 as the current recommendation for every Meta feed: the inspected Instagram Feed page now recommends 9:16. Likewise, a 15-second vertical video fits the duration guidance above but is not a promise of eligibility for every objective, ad format, country or account. Use the guide's placement/objective selectors and the actual campaign preview.

## Safe areas and readable copy

Meta's current Reels and Stories guides recommend keeping important text, logos and other key elements clear of **14% at the top, 35% at the bottom and 6% on each side**. For a 1080 × 1920 canvas, rounding the margins inward gives **269 px top, 672 px bottom, 65 px left and right**. Those pixel values are calculated from the published percentages; they are not separate platform limits. Background imagery may extend beyond this area. [Instagram Reels](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-reels), [Instagram Stories](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-story), [Facebook Reels](https://business-auth.facebook.com/business/ads-guide/update/video/facebook-facebook-reels).

Use the safe-zone overlay in Ads Manager and inspect the selected placement with its real primary text, CTA and account identity. Meta's own training explicitly recommends this check. Do not treat a template rectangle as proof that every overlay configuration is covered. [Meta Reels creative training](https://business.facebook.com/business/learn/video/reels-best-practices).

No universal numeric safe area for square X video or 4:5 Meta Feed was established by this research. Preview those surfaces instead of copying the vertical margins. The separate Meta help article about safe zones redirected to login, so this document does not assert an unverified additional disclaimer-specific percentage. Keep any essential qualification visible next to its claim in the creative.

## Export and review

1. Finalize the story, asset rights, claim qualifications and destination URL. Keep source references with the handoff.
2. Render the chosen layout deterministically. Frame count equals duration × frame rate: the 12-second, 30 fps example contains 360 video frames. Hold the final message long enough to read within the authored duration.
3. Inspect the encoded file with `ffprobe` or equivalent: dimensions, sample aspect ratio, codec, pixel format, constant frame rate, duration, frame count, file size and any audio stream. Check that the upload artifact is the intended version.
4. Watch the actual MP4 from beginning to end, muted and with audio when present. Inspect the opening frame, every transition, small text, qualifications, final frame and loop boundary. Check it at phone viewing size, not just enlarged on a desktop.
5. Supply the MP4, a chosen thumbnail/poster where supported, captions if needed, proposed post/ad copy, destination URL and a short export manifest. Record which placements were actually previewed and any warnings still unresolved.

**Creative text and ad copy are separate.** Text rendered into the video travels with its pixels. X post copy and Meta primary text, headline, description, CTA and destination are fields in the ad setup, with placement-dependent display. A drawn button in an MP4 is not itself clickable. Do not hide a material qualification solely in a separate field that may be omitted or truncated. For example, Meta documents Facebook Feed objectives/goals where its mobile ad footer, including the headline and CTA, is absent. [Facebook Feed display note](https://business-auth.facebook.com/business/ads-guide/update/video/facebook-feed).

## Upload as a draft, then review the placement

### X Ads

Open the intended account in [X Ads](https://ads.x.com/). Upload through its creative/media library or campaign composer and wait for both upload and processing to finish. X's help page describes **Creatives → Media → Upload Media**; the exact menu can vary. Choose the processed video, set the available thumbnail/metadata, and create the ad/post with its separate copy and destination. Review the selected placement and campaign settings, then save a draft or publish when the campaign is authorized. [X upload workflow](https://help.x.com/en/business-and-advertising/upload-a-video), [X campaign workflow](https://business.x.com/en/products/vertical-video-ads).

### Meta Ads Manager

Open the intended ad account in [Meta Ads Manager](https://adsmanager.facebook.com/), select or create the campaign and ad set, and confirm its objective and placements. At the ad level, choose the correct identity and the available manual-upload/single-video format. Upload the appropriate file, add separate primary text/headline/CTA/destination, and assign or adjust media for each selected placement where the account permits it. Inspect any automatic crops, text changes or creative enhancements before accepting them. Meta's official walkthrough shows manual upload, single image/video, ad text, placement previews and publishing; available controls differ by setup. [Meta creative workflow](https://eventsmanager.facebook.com/business/inspiration?page=2&tags%5B0%5D=video-ads).

Preview every included placement, including native UI overlays and the sound-off presentation. Resolve upload warnings, review budget/schedule/destination, and save a draft or publish only within the authorized campaign scope. A local export check, successful upload, platform approval, actual delivery and campaign performance are distinct outcomes. This guide claims none of the latter from a valid MP4 alone.

## Source access and freshness

- X Help Center and its Vertical Video Ads page were readable during this December 1, 2026 check.
- Meta Ads Guide content was readable through official `business-auth.facebook.com` pages. Some displayed broken sample-video embeds; the specification text remained available.
- The base Facebook Stories page was throttled. Its official Engagement/Messenger specification appeared in the search service's indexed primary-source extract; that exact objective-specific URL is linked in the table. This row was not verified through a successful direct page fetch.
- [Meta safe-zone help](https://www.facebook.com/business/help/980593475366490) redirected to a login/temporary-block page; [Instagram Reels creation help](https://business-auth.facebook.com/help/instagram/546362593027755) was throttled. The safe-area figures above come from readable placement guides, not an inferred reading of those restricted pages.
- No signed-in Ads Manager session, test upload, publication, spend or ad-review result was performed. Recheck official documentation and account previews when using this document after its verification date.
