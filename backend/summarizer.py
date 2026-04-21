import re
import anthropic
from dotenv import load_dotenv
from youtube_transcript_api import YouTubeTranscriptApi

load_dotenv()


def extract_video_id(url: str) -> str:
    patterns = [
        r"(?:v=|\/)([0-9A-Za-z_-]{11})",
        r"(?:youtu\.be\/)([0-9A-Za-z_-]{11})",
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    raise ValueError(f"Could not extract video ID from URL: {url}")


def fetch_transcript(video_id: str) -> str:
    api = YouTubeTranscriptApi()
    try:
        transcript = api.fetch(video_id, languages=["en"])
    except Exception:
        # Fall back to any available language
        transcript_list = api.list(video_id)
        transcript = transcript_list.find_transcript(
            [t.language_code for t in transcript_list]
        ).fetch()
    return " ".join(snippet.text for snippet in transcript)


def summarize(transcript: str) -> str:
    client = anthropic.Anthropic()

    with client.messages.stream(
        model="claude-opus-4-7",
        max_tokens=1024,
        system="You are an expert at summarizing video content. Be concise and insightful.",
        messages=[
            {
                "role": "user",
                "content": (
                    "Summarize this YouTube video transcript.\n\n"
                    "Return:\n"
                    "1. Main idea (1-2 sentences)\n"
                    "2. Key points (3-5 bullets)\n"
                    "3. Takeaway\n\n"
                    f"Transcript:\n{transcript}"
                ),
            }
        ],
    ) as stream:
        return stream.get_final_message().content[0].text


def summarize_video(url: str) -> str:
    video_id = extract_video_id(url)
    print(f"Fetching transcript for video: {video_id}")
    transcript = fetch_transcript(video_id)
    print(f"Transcript fetched ({len(transcript.split())} words). Summarizing...")
    return summarize(transcript)


if __name__ == "__main__":
    import sys

    if len(sys.argv) < 2:
        print("Usage: python summarizer.py <youtube_url>")
        sys.exit(1)

    url = sys.argv[1]
    summary = summarize_video(url)
    print("\n--- SUMMARY ---\n")
    print(summary)
