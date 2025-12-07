from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict, Optional
import sys
import os

# Add parent directory to path to import data
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from data import tweets_by_user, users, follow_edges
except ImportError:
    # Fallback if data.py doesn't exist
    tweets_by_user = {}
    users = {}
    follow_edges = []

app = FastAPI(title="Ad Personalities API")

# Configure CORS to allow requests from Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {"message": "Welcome to Ad Personalities API"}


@app.get("/health")
async def health():
    return {"status": "healthy"}


@app.get("/api/graph")
async def get_graph():
    """Get the user graph with nodes and edges."""
    # Transform users to include mock embeddings/sentiment/emotion
    graph_users = []
    for user_id, user_data in users.items():
        user_id_str = str(user_id)
        tweets = tweets_by_user.get(user_id, [])
        
        # Mock sentiment and emotion based on tweets
        sentiment = 0.0
        emotion = "neutral"
        categories = []
        
        if tweets:
            # Simple mock: positive sentiment if many tweets
            sentiment = min(0.5, len(tweets) / 100.0)
            emotions = ["happy", "excited", "neutral", "calm"]
            emotion = emotions[len(tweets) % len(emotions)]
            categories = ["tech", "AI", "startups"][:len(tweets) % 3 + 1]
        
        graph_users.append({
            "user_id": user_id_str,
            "id": user_id_str,
            "username": user_data.get("username", "unknown"),
            "followers_count": user_data.get("followers_count", 0),
            "following_count": user_data.get("following_count", 0),
            "sentiment": sentiment,
            "emotion": emotion,
            "categories": categories,
        })
    
    # Transform edges
    graph_edges = []
    for edge in follow_edges:
        graph_edges.append({
            "source": str(edge[0]),
            "target": str(edge[1]),
            "weight": 1.0,
        })
    
    return {
        "users": graph_users,
        "edges": graph_edges,
    }


@app.get("/api/tweets/recent")
async def get_recent_tweets(limit: int = 20):
    """Get recent tweets from all users."""
    all_tweets = []
    for user_id, tweets in tweets_by_user.items():
        for tweet in tweets[:10]:  # Limit per user
            all_tweets.append({
                "tweet_id": str(tweet.get("tweet_id", "")),
                "user_id": str(user_id),
                "username": tweet.get("username", "unknown"),
                "text": tweet.get("text", ""),
                "created_at": tweet.get("created_at", ""),
                "sentiment": 0.0,  # Mock
                "emotion": "neutral",  # Mock
                "categories": ["tech"],  # Mock
            })
    
    # Sort by tweet_id (newest first, assuming larger IDs are newer)
    all_tweets.sort(key=lambda x: int(x["tweet_id"]) if x["tweet_id"].isdigit() else 0, reverse=True)
    
    return {"tweets": all_tweets[:limit]}


@app.get("/api/tweets/user/{user_id}")
async def get_user_tweets(user_id: str, limit: int = 20):
    """Get tweets for a specific user."""
    user_id_int = int(user_id) if user_id.isdigit() else None
    
    if user_id_int not in tweets_by_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    tweets = tweets_by_user[user_id_int][:limit]
    
    transformed_tweets = []
    for tweet in tweets:
        transformed_tweets.append({
            "tweet_id": str(tweet.get("tweet_id", "")),
            "user_id": user_id,
            "username": tweet.get("username", "unknown"),
            "text": tweet.get("text", ""),
            "created_at": tweet.get("created_at", ""),
            "sentiment": 0.0,  # Mock - would come from enrichment pipeline
            "emotion": "neutral",  # Mock
            "categories": ["tech"],  # Mock
        })
    
    return {"tweets": transformed_tweets}


@app.get("/api/users/{user_id}/features")
async def get_user_features(user_id: str):
    """Get enriched features for a user."""
    user_id_int = int(user_id) if user_id.isdigit() else None
    
    if user_id_int not in users:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_data = users[user_id_int]
    tweets = tweets_by_user.get(user_id_int, [])
    
    # Mock feature generation
    interests = ["AI", "Technology", "Startups", "Innovation"]
    sentiment_avg = min(0.5, len(tweets) / 100.0)
    
    emotion_dist = {
        "happy": 0.3,
        "excited": 0.2,
        "neutral": 0.3,
        "calm": 0.2,
    }
    
    category_dist = {
        "tech": 0.4,
        "AI": 0.3,
        "startups": 0.2,
        "innovation": 0.1,
    }
    
    return {
        "user_id": user_id,
        "username": user_data.get("username", "unknown"),
        "interests": interests,
        "sentiment_pattern": {
            "average": sentiment_avg,
            "trend": "increasing" if len(tweets) > 50 else "stable",
            "volatility": 0.1,
        },
        "emotion_distribution": emotion_dist,
        "category_distribution": category_dist,
        "behavioral_style": "High engagement, tech-focused content creator",
        "graph_embedding": [0.1] * 128,  # Mock 128-dim embedding
    }


@app.get("/api/ads")
async def get_ads():
    """Get available ads."""
    return {
        "ads": [
            {
                "id": "1",
                "title": "Tech Innovation Summit",
                "description": "Join the future of technology",
                "category": "technology",
                "target_emotions": ["excited", "happy"],
                "target_categories": ["tech", "innovation"],
            },
            {
                "id": "2",
                "title": "Wellness Retreat",
                "description": "Find your inner peace",
                "category": "lifestyle",
                "target_emotions": ["calm", "happy"],
                "target_categories": ["wellness", "health"],
            },
            {
                "id": "3",
                "title": "Financial Planning Guide",
                "description": "Secure your financial future",
                "category": "finance",
                "target_emotions": ["neutral", "calm"],
                "target_categories": ["finance", "investment"],
            },
        ]
    }


@app.get("/api/users/{user_id}/ad-scores")
async def get_ad_scores(user_id: str):
    """Get ad relevance scores for a user."""
    user_id_int = int(user_id) if user_id.isdigit() else None
    
    if user_id_int not in users:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Mock scoring - in production, this would use GNN embeddings, emotion state, etc.
    scores = {
        "1": {
            "ad_id": "1",
            "score": 0.85,
            "factors": {
                "graph_similarity": 0.8,
                "emotion_match": 0.9,
                "category_match": 0.85,
                "sentiment_alignment": 0.8,
            },
            "explanation": "High relevance: User's tech interests and excited emotional state align well with this ad.",
        },
        "2": {
            "ad_id": "2",
            "score": 0.45,
            "factors": {
                "graph_similarity": 0.4,
                "emotion_match": 0.5,
                "category_match": 0.3,
                "sentiment_alignment": 0.5,
            },
            "explanation": "Moderate relevance: Some alignment but category mismatch.",
        },
        "3": {
            "ad_id": "3",
            "score": 0.35,
            "factors": {
                "graph_similarity": 0.3,
                "emotion_match": 0.4,
                "category_match": 0.2,
                "sentiment_alignment": 0.4,
            },
            "explanation": "Low relevance: Category and emotional state don't align well.",
        },
    }
    
    return {"scores": scores}

