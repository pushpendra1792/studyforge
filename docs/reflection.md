# Reflection

## What was hardest and why

Making the AI output reliable was the hardest part. The app depends on the model returning clean JSON, and the free reasoning model I used doesn't always do that. It's slow, and sometimes it wraps the JSON in extra text or thinking tags. Parsing the response was only half of it. I also had to validate it with Zod, retry once with the validation error fed back to the model, and add a fallback model for when the main one times out or hits a rate limit.

Timeouts were a close second. My first setup allowed 5 minutes for a response, which looked fine in code but would feel broken to a real user staring at a spinner. I cut it down to 45 seconds and tested what the user sees when it fails.

## What I would do differently next time

I'd write tests alongside each feature instead of adding them in a big batch afterwards. I'd also pick a faster, non-reasoning model from the start, since it would have saved me most of the parsing and timeout headaches. With more time I'd add browser end-to-end tests and replace the in-memory rate limiter with a shared store like Redis, because the current one only works per server instance.

## One thing that surprised me

I thought a Lighthouse performance score of 93 meant there wasn't much left to fix. When I looked at the report, the form library (Zod) was being loaded in the first page bundle even though it's only needed after a response comes back. Loading it only when needed took it out of the initial load. It was a small change, but I wouldn't have found it without reading the audit instead of just looking at the score.