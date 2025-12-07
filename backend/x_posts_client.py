"""Simple client for X API Posts endpoints."""

import requests
from typing import Optional


class XPostsClient:
    """Client for interacting with X API Posts endpoints.
    
    Provides read-only access to Posts endpoints including single post lookup,
    multiple posts lookup, user posts timeline, and recent post search.
    """

    def __init__(self, bearer_token: str, base_url: str = "https://api.x.com/2") -> None:
        """Initialize the client with a bearer token.
        
        Args:
            bearer_token: X API bearer token for authentication.
            base_url: Base URL for the X API (defaults to https://api.x.com/2).
        """
        self.base_url = base_url
        self.bearer_token = bearer_token

    def _request(self, path: str, params: Optional[dict] = None) -> dict:
        """Send a GET request to the X API and return the JSON response.
        
        Args:
            path: API endpoint path (e.g., '/tweets/123').
            params: Optional query parameters.
            
        Returns:
            Parsed JSON response as a dictionary.
            
        Raises:
            RuntimeError: If the response status code is not 2xx.
        """
        url = self.base_url + path
        headers = {
            "Authorization": f"Bearer {self.bearer_token}",
            "Accept": "application/json",
        }
        
        response = requests.get(url, headers=headers, params=params)
        
        if 200 <= response.status_code < 300:
            return response.json()
        else:
            raise RuntimeError(
                f"Request failed with status {response.status_code}: {response.text}"
            )

    def get_post(self, post_id: str) -> dict:
        """Get a single post by its ID.
        
        Args:
            post_id: The ID of the post to retrieve.
            
        Returns:
            JSON response containing the post data.
        """
        path = f"/tweets/{post_id}"
        return self._request(path)

    def get_posts(self, post_ids: list[str]) -> dict:
        """Get multiple posts by their IDs.
        
        Args:
            post_ids: List of post IDs to retrieve.
            
        Returns:
            JSON response containing the posts data.
        """
        path = "/tweets"
        params = {"ids": ",".join(post_ids)}
        return self._request(path, params)

    def get_user_posts(
        self,
        user_id: str,
        max_results: Optional[int] = None,
        pagination_token: Optional[str] = None,
    ) -> dict:
        """Get a user's posts (user post timeline).
        
        Args:
            user_id: The ID of the user whose posts to retrieve.
            max_results: Optional maximum number of results to return.
            pagination_token: Optional token for pagination.
            
        Returns:
            JSON response containing the user's posts.
        """
        path = f"/users/{user_id}/tweets"
        params = {}
        if max_results is not None:
            params["max_results"] = max_results
        if pagination_token is not None:
            params["pagination_token"] = pagination_token
        return self._request(path, params if params else None)

    def search_recent_posts(
        self,
        query: str,
        max_results: Optional[int] = None,
        next_token: Optional[str] = None,
    ) -> dict:
        """Search for recent posts matching a query.
        
        Args:
            query: Search query string.
            max_results: Optional maximum number of results to return.
            next_token: Optional token for pagination.
            
        Returns:
            JSON response containing matching posts.
        """
        path = "/tweets/search/recent"
        params = {"query": query}
        if max_results is not None:
            params["max_results"] = max_results
        if next_token is not None:
            params["next_token"] = next_token
        return self._request(path, params)

    def get_user_id_by_username(self, username: str) -> dict:
        """Get user information by username.
        
        Args:
            username: The username (with or without @ prefix).
            
        Returns:
            JSON response containing the user data including user ID.
        """
        # Remove @ if present
        username = username.lstrip("@")
        path = f"/users/by/username/{username}"
        return self._request(path)

    def get_user_following(
        self,
        user_id: str,
        max_results: Optional[int] = None,
        pagination_token: Optional[str] = None,
    ) -> dict:
        """Get users that a user is following.
        
        Args:
            user_id: The ID of the user.
            max_results: Optional maximum number of results to return.
            pagination_token: Optional token for pagination.
            
        Returns:
            JSON response containing the users being followed.
        """
        path = f"/users/{user_id}/following"
        params = {}
        if max_results is not None:
            params["max_results"] = max_results
        if pagination_token is not None:
            params["pagination_token"] = pagination_token
        return self._request(path, params if params else None)

    def get_user_followers(
        self,
        user_id: str,
        max_results: Optional[int] = None,
        pagination_token: Optional[str] = None,
    ) -> dict:
        """Get users that follow a user.
        
        Args:
            user_id: The ID of the user.
            max_results: Optional maximum number of results to return.
            pagination_token: Optional token for pagination.
            
        Returns:
            JSON response containing the followers.
        """
        path = f"/users/{user_id}/followers"
        params = {}
        if max_results is not None:
            params["max_results"] = max_results
        if pagination_token is not None:
            params["pagination_token"] = pagination_token
        return self._request(path, params if params else None)

