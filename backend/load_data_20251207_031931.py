# Auto-generated from scraped data
import json

# Convert string keys to int keys
with open('scraped_data_20251207_031931.json', 'r') as file:
    data = json.load(file)

tweets_by_user = {
    int(k): v for k, v in data['tweets_by_user'].items()
}

users = {
    int(k): v for k, v in data['users'].items()
}

follow_edges = [
    (int(edge[0]), int(edge[1])) for edge in data['follow_edges']
]
