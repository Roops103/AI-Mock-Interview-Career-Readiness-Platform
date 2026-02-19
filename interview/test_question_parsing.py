#!/usr/bin/env python3
"""
Test script for question parsing functionality
"""

import requests
import json

# Your LLM output example
llm_output = '''{
  "id": "cmpl-dq5g4s4crj08bsjm9b55o7",
  "object": "text_completion",
  "created": 1757134374,
  "model": "openai/gpt-oss-20b",
  "choices": [
    {
      "index": 0,
      "text": "<|channel|>analysis<|message|>Need 5 questions.<|end|><|start|>assistant<|channel|>final<|message|>1. **Basic Syntax & Semantics**  \n   *Create an HTML page that includes a header, navigation bar, main content area with two articles, and a footer. Each article should contain a title (`<h2>`), a paragraph of text, and an image with appropriate `alt` text. Ensure the document uses proper doctype, language attribute, and semantic tags.*\n\n2. **Form Handling & Accessibility**  \n   *Design a contact form that collects a user's name, email, subject, and message. Use `<label>` elements correctly linked to each input, provide placeholder hints, enforce required fields with HTML5 validation attributes, and include ARIA roles or attributes where necessary to improve screen‑reader accessibility.*\n\n3. **Responsive Layout with CSS Grid/Flexbox**  \n   *Using only HTML and inline styles (no external CSS files), construct a two‑column layout that displays side‑by‑side on desktop screens but stacks vertically on viewports narrower than 600 px. Include at least one image that scales proportionally within its column.*\n\n4. **Semantic Markup for SEO & Rich Snippets**  \n   *Mark up a blog post page using schema.org microdata to describe the article's headline, author, publication date, and publisher. Incorporate structured data attributes directly into the HTML so search engines can recognize these properties without additional scripts.*\n\n5. **Progressive Enhancement with Custom Elements**  \n   *Create a custom `<user-card>` web component that displays a user's avatar, name, and bio. The component should accept `src`, `name`, and `bio` as attributes, render fallback content when attributes are missing, and expose a method to update the displayed information dynamically via JavaScript.*",
      "logprobs": null,
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 123,
    "completion_tokens": 358,
    "total_tokens": 481
  },
  "stats": {}
}'''

def test_parsing():
    """Test the question parsing with your backend"""
    backend_url = "http://localhost:5000/test_question_parsing"
    
    try:
        response = requests.post(backend_url, json={"raw_text": llm_output})
        if response.status_code == 200:
            result = response.json()
            print("✅ Parsing successful!")
            print(f"📊 Found {result['count']} questions:")
            print("\n" + "="*50)
            for i, question in enumerate(result['cleaned_questions'], 1):
                print(f"{i}. {question}")
                print()
        else:
            print(f"❌ Error: {response.status_code}")
            print(response.text)
    except requests.exceptions.ConnectionError:
        print("❌ Could not connect to backend. Make sure it's running on localhost:5000")
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    print("🧪 Testing Question Parsing...")
    print("="*50)
    test_parsing()


