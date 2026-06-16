from flask import Flask, jsonify, render_template
import feedparser
import re
import hashlib
import urllib.request
import ssl

app = Flask(__name__)

# Feed URL
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    # Configure SSL context to bypass issues if any, though feedparser handles it
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    
    # We use feedparser to parse the RSS/Atom feed
    feed = feedparser.parse(FEED_URL)
    
    if feed.bozo and not feed.entries:
        # If feedparser failed completely, return empty or raise
        raise Exception(f"Failed to parse feed: {feed.bozo_exception}")

    updates = []
    
    for entry in feed.entries:
        date_str = entry.title  # e.g., "June 15, 2026"
        entry_id = entry.get('id', '')
        link = entry.get('link', 'https://cloud.google.com/bigquery/docs/release-notes')
        
        # Get content
        content = ""
        if 'content' in entry and entry.content:
            content = entry.content[0].value
        elif 'summary' in entry:
            content = entry.summary
            
        if not content:
            continue
            
        # Parse the HTML content to extract individual updates split by <h3>
        # Google's release notes are structured with <h3>Tag</h3> followed by paragraphs/lists
        matches = list(re.finditer(r'<h3>(.*?)</h3>', content))
        
        if not matches:
            # Fallback if no h3 is found
            text = re.sub(r'<[^>]+>', '', content)
            text = re.sub(r'\s+', ' ', text).strip()
            uid = hashlib.md5(f"{date_str}-{text[:40]}".encode('utf-8')).hexdigest()
            updates.append({
                'id': uid,
                'date': date_str,
                'type': 'Update',
                'html': content,
                'text': text,
                'link': link
            })
        else:
            for i, match in enumerate(matches):
                start = match.end()
                end = matches[i+1].start() if i + 1 < len(matches) else len(content)
                update_type = match.group(1).strip()
                update_html = content[start:end].strip()
                
                # Strip HTML tags for clean text representation
                text = re.sub(r'<[^>]+>', '', update_html)
                text = re.sub(r'\s+', ' ', text).strip()
                
                # Create a stable unique ID
                uid_source = f"{date_str}-{update_type}-{text[:40]}"
                uid = hashlib.md5(uid_source.encode('utf-8')).hexdigest()
                
                updates.append({
                    'id': uid,
                    'date': date_str,
                    'type': update_type,
                    'html': update_html,
                    'text': text,
                    'link': link
                })
                
    return updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/updates')
def get_updates():
    try:
        updates = fetch_and_parse_feed()
        return jsonify({
            'success': True,
            'updates': updates,
            'count': len(updates)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=8000)
