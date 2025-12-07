# Ad Personalities - Real-time User Graph for Ad Targeting

A dynamic, real-time user graph visualization system for ad targeting that transforms X (Twitter) posts into an interactive 3D network visualization.

## Features

- **3D User Graph Visualization**: Interactive 3D network using spacekit.js showing users as nodes and connections as edges
- **Real-time Tweet Feed**: Live updates of tweets with sentiment, emotion, and category tags
- **User Features Panel**: Displays per-user features including:
  - Interests and behavioral patterns
  - Sentiment trends and volatility
  - Emotion distribution
  - Category distribution
  - Graph embeddings
- **Ad Scoring System**: Real-time ad relevance scoring based on:
  - Graph embedding similarity
  - Emotion matching
  - Category alignment
  - Sentiment alignment

## Architecture

The system consists of:

1. **Backend (FastAPI)**: Python API server providing:
   - Graph data endpoints
   - Tweet feeds
   - User features
   - Ad scoring

2. **Frontend (Next.js)**: React-based dashboard with:
   - 3D graph visualization (spacekit.js)
   - Real-time tweet feed
   - User features panel
   - Ad scoring interface

## Setup

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
npm install
npm run dev
```

The frontend will be available at `http://localhost:3000`
The backend API will be available at `http://localhost:8000`

## Data Pipeline

1. **Data Collection**: X API posts are collected via `load_data.py`
2. **Enrichment**: Each tweet is enriched with:
   - Embeddings
   - Sentiment analysis
   - Emotion detection
   - Category tags
3. **Aggregation**: Per-user features are computed from tweet data
4. **Graph Construction**: User graph built from follow relationships and interactions
5. **GNN Training**: Graph Neural Network produces graph embeddings
6. **Real-time Updates**: Continuous updates to user emotional/category state
7. **Ad Scoring**: Ads are scored based on graph embeddings, emotion, and metadata

## API Endpoints

- `GET /api/graph` - Get user graph with nodes and edges
- `GET /api/tweets/recent` - Get recent tweets from all users
- `GET /api/tweets/user/{user_id}` - Get tweets for a specific user
- `GET /api/users/{user_id}/features` - Get enriched features for a user
- `GET /api/ads` - Get available ads
- `GET /api/users/{user_id}/ad-scores` - Get ad relevance scores for a user

## Usage

1. Start the backend server
2. Start the frontend development server
3. Open `http://localhost:3000` in your browser
4. The dashboard will display:
   - 3D user graph on the left
   - Real-time tweet feed on the top right
   - User features panel on the bottom right
   - Ad scoring panel at the bottom
5. Click on users in the graph to see their features and ad scores

## Technologies

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **3D Visualization**: spacekit.js, Three.js
- **Backend**: FastAPI, Python
- **Data**: X API (Twitter)

## Development

The system uses mock data by default. To use real data:

1. Set `X_BEARER_TOKEN` environment variable
2. Run `python backend/load_data.py` to fetch data from X API
3. The data will be saved to `data.py` and loaded by the backend
