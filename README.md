# BigQuery Release Notes Monitor

A modern, responsive, and aesthetically stunning web dashboard built with Python Flask and plain vanilla HTML, CSS, and JS. It tracks BigQuery release updates from the official Google Cloud feed, aggregates statistics, supports real-time text searching and category filtering, and integrates a custom X/Twitter post composer to share updates instantly.

## Tech Stack
- **Backend**: Python 3.9+ & Flask
- **Feed Parser**: Feedparser (robust Atom/RSS XML parser)
- **Frontend**: Plain Vanilla HTML5, CSS3 (Glassmorphic dark design system, glowing accents, circular progress meters), and JS (ES6 class-free state management, reactive elements)

---

## Getting Started

Follow these steps to run the application locally:

### 1. Set Up Virtual Environment (Optional but recommended)
If you haven't set up a virtual environment, create one:
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install Dependencies
Install the required packages:
```bash
pip install -r requirements.txt
```

### 3. Start the Flask Server
Run the Flask application:
```bash
python3 app.py
```
The server will start running on `http://127.0.0.1:8000/`.

---

## Key Features

1. **Automatic Feed Splitting**: The official feed groups all changes under a single entry per day. This app parses individual updates from within each entry, splitting features, issues, and deprecations, enabling you to select and interact with a *specific* update.
2. **Dashboard Statistics**: Dynamic metric cards displaying total updates, features count, issues count, and deprecations in real time.
3. **Keyword Search & Filters**: Live, instantaneous searching of titles and description keywords alongside pill filters for `Features`, `Issues`, `Deprecations`, and `Others`.
4. **Custom X (Twitter) Composer Modal**: 
   - Displays a live preview of your draft.
   - Automatically truncates and constructs tweet drafts to guarantee they fit within X's character limit.
   - Interactive SVG progress ring tracking character count, warning you with yellow/red highlights as you approach/exceed 280 characters.
   - Opens Twitter/X intent directly to post.
