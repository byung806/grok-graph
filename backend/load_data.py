"""Load data from X API and format it for the pipeline."""

import os
from typing import Optional
from x_posts_client import XPostsClient


# API limits to prevent excessive token usage
MAX_TWEETS_PER_USER = 100  # Maximum tweets to fetch per user
MAX_FOLLOWING_PER_USER = 100  # Maximum following relationships to fetch per user
MAX_FOLLOWERS_PER_USER = 100  # Maximum followers to fetch per user

# Initialize the X API client
bearer_token = os.getenv("X_BEARER_TOKEN", "AAAAAAAAAAAAAAAAAAAAAJJ25wEAAAAAZ62SixYYdibXPCy7QtmQuAgpqXM%3DTAmnRIK5njgSCSMqCWuUq4w0u6FZW6b75bXKNXHX6QF4Lk1Qdg")
client = XPostsClient(bearer_token=bearer_token)


def transform_tweet(tweet_data: dict, user_id: int, username: str) -> dict:
    """Transform X API tweet response to pipeline format.
    
    Args:
        tweet_data: Raw tweet data from X API.
        user_id: The user ID who posted this tweet.
        username: The username who posted this tweet.
        
    Returns:
        Transformed tweet in pipeline format.
    """
    tweet_id = int(tweet_data.get("id", 0))
    
    # Build referenced_tweets list
    referenced_tweets = []
    if "referenced_tweets" in tweet_data:
        for ref in tweet_data["referenced_tweets"]:
            ref_type = ref.get("type", "")
            # Map X API types to pipeline types
            if ref_type == "quoted":
                ref_type = "quoted"
            elif ref_type == "retweeted":
                ref_type = "retweeted"
            elif ref_type == "replied_to":
                ref_type = "replied_to"
            
            # Note: X API referenced_tweets only has id and type
            # We need to fetch the referenced tweet to get user_id
            # For now, we'll set user_id to None and let the pipeline handle it
            referenced_tweets.append({
                "type": ref_type,
                "user_id": None,  # Will need to be filled by fetching referenced tweet
                "tweet_id": int(ref.get("id", 0))
            })
    
    # Extract metrics if available
    metrics = {}
    if "public_metrics" in tweet_data:
        metrics = {
            "replies": tweet_data["public_metrics"].get("reply_count", 0),
            "retweets": tweet_data["public_metrics"].get("retweet_count", 0),
            "likes": tweet_data["public_metrics"].get("like_count", 0),
            "quotes": tweet_data["public_metrics"].get("quote_count", 0),
        }
    
    transformed = {
        "tweet_id": tweet_id,
        "user_id": user_id,
        "username": username,
        "text": tweet_data.get("text", ""),
        "created_at": tweet_data.get("created_at", ""),
        "in_reply_to_user_id": int(tweet_data["in_reply_to_user_id"]) if tweet_data.get("in_reply_to_user_id") else None,
        "in_reply_to_tweet_id": int(tweet_data["in_reply_to_tweet_id"]) if tweet_data.get("in_reply_to_tweet_id") else None,
        "referenced_tweets": referenced_tweets,
    }
    
    if metrics:
        transformed["metrics"] = metrics
    
    return transformed


def fetch_user_data(username: str) -> tuple[int, dict, list[dict]]:
    """Fetch user data and all available tweets from X API using pagination.
    
    Args:
        username: Username (with or without @).
        
    Returns:
        Tuple of (user_id, user_info_dict, list_of_tweets).
    """
    # Get user info
    user_response = client.get_user_id_by_username(username)
    user_data = user_response.get("data", {})
    user_id = int(user_data.get("id", 0))
    
    username = user_data.get("username", "")
    
    user_info = {
        "username": username,
        "followers_count": user_data.get("public_metrics", {}).get("followers_count", 0),
        "following_count": user_data.get("public_metrics", {}).get("following_count", 0),
        "created_at": user_data.get("created_at", ""),
        "profile_description": user_data.get("description", ""),
    }
    
    # Fetch tweets using pagination (with limit)
    tweets = []
    pagination_token = None
    max_results_per_page = 100  # X API max per request
    page_count = 0
    
    while len(tweets) < MAX_TWEETS_PER_USER:
        page_count += 1
        remaining = MAX_TWEETS_PER_USER - len(tweets)
        
        # X API requires max_results to be between 5 and 100
        if remaining < 5:
            print(f"  Remaining items ({remaining}) less than minimum (5), stopping")
            break
        
        page_size = min(max_results_per_page, remaining)
        
        print(f"  Fetching page {page_count}...", end=" ")
        
        # Get user tweets for this page
        tweets_response = client.get_user_posts(
            str(user_id), 
            max_results=page_size,
            pagination_token=pagination_token
        )
        
        tweets_data = tweets_response.get("data", [])
        
        # Transform and add tweets
        for tweet in tweets_data:
            if len(tweets) >= MAX_TWEETS_PER_USER:
                break
            transformed_tweet = transform_tweet(tweet, user_id, username)
            tweets.append(transformed_tweet)
        
        print(f"got {len(tweets_data)} tweets (total: {len(tweets)})")
        
        # Check if we've reached the limit
        if len(tweets) >= MAX_TWEETS_PER_USER:
            print(f"  Reached limit of {MAX_TWEETS_PER_USER} tweets")
            break
        
        # Check for next page
        meta = tweets_response.get("meta", {})
        pagination_token = meta.get("next_token")
        
        if not pagination_token:
            print(f"  No more pages available")
            break
    
    return user_id, user_info, tweets


def enrich_referenced_tweets(tweets: list[dict]) -> list[dict]:
    """Enrich referenced tweets with user_id by fetching referenced tweets.
    
    Args:
        tweets: List of tweet dictionaries.
        
    Returns:
        List of tweets with enriched referenced_tweets.
    """
    for tweet in tweets:
        for ref in tweet.get("referenced_tweets", []):
            if ref.get("user_id") is None:
                try:
                    ref_tweet_id = ref.get("tweet_id")
                    if ref_tweet_id:
                        ref_response = client.get_post(str(ref_tweet_id))
                        ref_tweet_data = ref_response.get("data", {})
                        ref["user_id"] = int(ref_tweet_data.get("author_id", 0)) if ref_tweet_data.get("author_id") else None
                except Exception:
                    # If we can't fetch, leave as None
                    pass
    return tweets


def fetch_user_following(user_id: int) -> list[int]:
    """Fetch users that a user is following (up to limit).
    
    Args:
        user_id: The user ID.
        
    Returns:
        List of user IDs that the user is following.
    """
    following_ids = []
    pagination_token = None
    max_results_per_page = 100  # X API max per request (5-100)
    page_count = 0
    
    while len(following_ids) < MAX_FOLLOWING_PER_USER:
        page_count += 1
        remaining = MAX_FOLLOWING_PER_USER - len(following_ids)
        
        # X API requires max_results to be between 5 and 1000 for following/followers
        if remaining < 5:
            print(f"  Remaining items ({remaining}) less than minimum (5), stopping")
            break
        
        page_size = min(max_results_per_page, remaining)
        
        print(f"  Fetching following page {page_count}...", end=" ")
        
        try:
            following_response = client.get_user_following(
                str(user_id),
                max_results=page_size,
                pagination_token=pagination_token
            )
            
            following_data = following_response.get("data", [])
            
            # Extract user IDs
            for user in following_data:
                if len(following_ids) >= MAX_FOLLOWING_PER_USER:
                    break
                following_id = int(user.get("id", 0))
                if following_id:
                    following_ids.append(following_id)
            
            print(f"got {len(following_data)} users (total: {len(following_ids)})")
            
            # Check if we've reached the limit
            if len(following_ids) >= MAX_FOLLOWING_PER_USER:
                print(f"  Reached limit of {MAX_FOLLOWING_PER_USER} following")
                break
            
            # Check for next page
            meta = following_response.get("meta", {})
            pagination_token = meta.get("next_token")
            
            if not pagination_token:
                print(f"  No more following pages available")
                break
                
        except Exception as e:
            print(f"Error fetching following: {e}")
            break
    
    return following_ids


def fetch_user_followers(user_id: int) -> list[int]:
    """Fetch users that follow a user (up to limit).
    
    Args:
        user_id: The user ID.
        
    Returns:
        List of user IDs that follow the user.
    """
    follower_ids = []
    pagination_token = None
    max_results_per_page = 100  # X API max per request (5-100)
    page_count = 0
    
    while len(follower_ids) < MAX_FOLLOWERS_PER_USER:
        page_count += 1
        remaining = MAX_FOLLOWERS_PER_USER - len(follower_ids)
        
        # X API requires max_results to be between 5 and 1000 for following/followers
        if remaining < 5:
            print(f"  Remaining items ({remaining}) less than minimum (5), stopping")
            break
        
        page_size = min(max_results_per_page, remaining)
        
        print(f"  Fetching followers page {page_count}...", end=" ")
        
        try:
            followers_response = client.get_user_followers(
                str(user_id),
                max_results=page_size,
                pagination_token=pagination_token
            )
            
            followers_data = followers_response.get("data", [])
            
            # Extract user IDs
            for user in followers_data:
                if len(follower_ids) >= MAX_FOLLOWERS_PER_USER:
                    break
                follower_id = int(user.get("id", 0))
                if follower_id:
                    follower_ids.append(follower_id)
            
            print(f"got {len(followers_data)} users (total: {len(follower_ids)})")
            
            # Check if we've reached the limit
            if len(follower_ids) >= MAX_FOLLOWERS_PER_USER:
                print(f"  Reached limit of {MAX_FOLLOWERS_PER_USER} followers")
                break
            
            # Check for next page
            meta = followers_response.get("meta", {})
            pagination_token = meta.get("next_token")
            
            if not pagination_token:
                print(f"  No more followers pages available")
                break
                
        except Exception as e:
            print(f"Error fetching followers: {e}")
            break
    
    return follower_ids


# Main data loading
# List of usernames to fetch data for
usernames = ["@aaditsh"]  # Add more usernames as needed

tweets_by_user: dict[int, list[dict]] = {}
users: dict[int, dict] = {}
follow_edges: list[tuple[int, int]] = []

# Fetch data for each user
for username in usernames:
    try:
        print(f"Fetching data for {username}...")
        user_id, user_info, tweets = fetch_user_data(username)
        
        if not user_id:
            print(f"  Could not get user ID for {username}")
            continue
        
        # Enrich referenced tweets with user_id
        if tweets:
            tweets = enrich_referenced_tweets(tweets)
            tweets_by_user[user_id] = tweets
            print(f"  Fetched {len(tweets)} tweets for user {user_id}")
        else:
            print(f"  No tweets found for {username}")
        
        # Store user info even if no tweets
        users[user_id] = user_info
        
        # Fetch following relationships
        print(f"  Fetching following for user {user_id}...")
        following_ids = fetch_user_following(user_id)
        for followed_id in following_ids:
            follow_edges.append((user_id, followed_id))
        
        # Fetch followers relationships
        print(f"  Fetching followers for user {user_id}...")
        follower_ids = fetch_user_followers(user_id)
        for follower_id in follower_ids:
            follow_edges.append((follower_id, user_id))
        
        print(f"  Added {len(following_ids)} following and {len(follower_ids)} followers")
            
    except Exception as e:
        print(f"Error fetching data for {username}: {e}")

print(f"\nLoaded data:")
print(f"  Users: {len(users)}")
print(f"  Total tweets: {sum(len(tweets) for tweets in tweets_by_user.values())}")
print(f"  Follow edges: {len(follow_edges)}")

# Save data to file
import json

output_file = "data.py"
print(f"\nSaving data to {output_file}...")

with open(output_file, "w", encoding="utf-8") as f:
    f.write("# Data loaded from X API\n")
    f.write("# Generated by load_data.py\n\n")
    
    # Write tweets_by_user
    f.write("tweets_by_user: dict[int, list[dict]] = ")
    f.write(json.dumps(tweets_by_user, indent=4, ensure_ascii=False))
    f.write("\n\n")
    
    # Write users
    f.write("users: dict[int, dict] = ")
    f.write(json.dumps(users, indent=4, ensure_ascii=False))
    f.write("\n\n")
    
    # Write follow_edges
    f.write("follow_edges: list[tuple[int, int]] = [\n")
    for follower, followed in follow_edges:
        f.write(f"    ({follower}, {followed}),\n")
    f.write("]\n")

print(f"Data saved to {output_file}")

