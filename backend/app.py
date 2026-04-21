import uuid
import json
import anthropic
from dotenv import load_dotenv
from flask import Flask, Response, render_template, request, stream_with_context
from flask_cors import CORS
from summarizer import extract_video_id, fetch_transcript

load_dotenv()

app = Flask(__name__)
CORS(app)

# session_id -> {transcript, history}
store: dict = {}

MAX_TRANSCRIPT_CHARS = 80_000


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/summarize", methods=["POST"])
def summarize_route():
    url = request.get_json()["url"]
    session_id = str(uuid.uuid4())

    def generate():
        try:
            video_id = extract_video_id(url)
            transcript = fetch_transcript(video_id)[:MAX_TRANSCRIPT_CHARS]
            store[session_id] = {"transcript": transcript, "history": []}

            yield f"data: {json.dumps({'type': 'session', 'session_id': session_id})}\n\n"

            client = anthropic.Anthropic()
            full_text: list[str] = []

            with client.messages.stream(
                model="claude-opus-4-7",
                max_tokens=1024,
                system="You are an expert at summarizing video content. Be concise and insightful.",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "text",
                                "text": f"Transcript:\n{transcript}",
                                "cache_control": {"type": "ephemeral"},
                            },
                            {
                                "type": "text",
                                "text": (
                                    "Summarize this YouTube video.\n\n"
                                    "Format your response as:\n"
                                    "**Main Idea** (1-2 sentences)\n\n"
                                    "**Key Points**\n- ...\n\n"
                                    "**Takeaway** (1 sentence)"
                                ),
                            },
                        ],
                    }
                ],
            ) as stream:
                for text in stream.text_stream:
                    full_text.append(text)
                    yield f"data: {json.dumps({'type': 'text', 'text': text})}\n\n"

            store[session_id]["history"] = [
                {"role": "user", "content": "Please summarize this video."},
                {"role": "assistant", "content": "".join(full_text)},
            ]

        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.route("/ask", methods=["POST"])
def ask_route():
    data = request.get_json()
    session_id = data["session_id"]
    question = data["question"]

    session_data = store.get(session_id)
    if not session_data:
        return {"error": "Session not found"}, 404

    def generate():
        try:
            client = anthropic.Anthropic()
            transcript = session_data["transcript"]
            history = session_data["history"]
            full_text: list[str] = []

            with client.messages.stream(
                model="claude-opus-4-7",
                max_tokens=1024,
                system=[
                    {
                        "type": "text",
                        "text": (
                            "You are a helpful assistant answering questions about a YouTube video. "
                            "Answer based on the transcript provided.\n\n"
                            f"Transcript:\n{transcript}"
                        ),
                        "cache_control": {"type": "ephemeral"},
                    }
                ],
                messages=history + [{"role": "user", "content": question}],
            ) as stream:
                for text in stream.text_stream:
                    full_text.append(text)
                    yield f"data: {json.dumps({'type': 'text', 'text': text})}\n\n"

            session_data["history"].append({"role": "user", "content": question})
            session_data["history"].append({"role": "assistant", "content": "".join(full_text)})

        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


if __name__ == "__main__":
    app.run(debug=True, port=5001)
