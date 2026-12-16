CREDENCE — Credit Risk Frontend

Files
- index.html: frontend form and result panel
- style.css: responsive styling, animations and visual design
- script.js: sends the form payload to your existing FastAPI endpoint

Run
1. Keep main.py and both PKL files unchanged.
2. Start your existing FastAPI backend, for example:
   uvicorn main:app --reload
3. Serve this frontend folder (recommended):
   python -m http.server 5500
4. Open http://127.0.0.1:5500

API connection
- script.js currently calls http://127.0.0.1:8000/predict.
- Change API_URL in script.js only if your backend runs on another host/port.
- The request fields and response keys are aligned to the uploaded main.py.
- The dropdown values use common credit-risk dataset categories. Ensure they match the exact categories used when training your model; adjust only the dropdown options in index.html if your training data uses different labels.

No backend files are included or modified.
