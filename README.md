# StyleMatrix — Fashion Styling and Outfit Design Studio

StyleMatrix is a digital fashion styling studio designed to help users organize wardrobes, experiment with outfit combinations, create fashion moodboards, and build personalized lookbooks.

## Features

- Digital wardrobe management
- Outfit composition workspace
- Drag-and-drop outfit builder
- Fashion moodboard creation
- Color matching and palette exploration
- Personal style profiles
- Seasonal outfit collections
- Outfit calendar and planning
- Lookbook creation
- Clothing category management
- Local image uploads
- Export outfit and style boards

## Technology Stack

- Python
- Flask
- Flask Blueprints
- HTML5
- CSS3
- JavaScript
- Bootstrap 5
- JSON file-based storage
- Browser LocalStorage

## Project Structure

```text
StyleMatrix/
├── app.py
├── config.py
├── requirements.txt
├── data/
├── blueprints/
│   ├── auth/
│   ├── dashboard/
│   ├── wardrobe/
│   ├── outfits/
│   └── lookbooks/
├── templates/
├── static/
│   ├── css/
│   ├── js/
│   └── uploads/
└── README.md
```

## Installation

```bash
git clone YOUR_REPOSITORY_URL
cd StyleMatrix
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Visit `http://127.0.0.1:5000/`.

## Storage

Uses local JSON files and browser storage. Uploaded images are stored locally. No database or external API keys are required.

## Design Direction

An editorial fashion-inspired interface using ivory, espresso, dusty rose, and muted olive. The visual experience focuses on clean compositions, expressive typography, and elegant image presentation.

## Project Goal

To create a digital environment for personal styling, wardrobe organization, and creative fashion experimentation.
