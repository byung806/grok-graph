'use client';

import { useState, useEffect } from 'react';

interface Tweet {
  tweet_id: string;
  user_id: string;
  username: string;
  text: string;
  created_at: string;
  embedding?: number[];
  sentiment?: number;
  emotion?: string;
  categories?: string[];
}

interface TweetFeedProps {
  userId?: string;
  realTime?: boolean;
}

export default function TweetFeed({ userId, realTime = false }: TweetFeedProps) {
  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTweets();
    
    if (realTime) {
      const interval = setInterval(fetchTweets, 5000); // Poll every 5 seconds
      return () => clearInterval(interval);
    }
  }, [userId, realTime]);

  const fetchTweets = async () => {
    setLoading(true);
    try {
      // Use mock data for now
      const mockTweets: Tweet[] = [
        {
          tweet_id: '1',
          user_id: userId || '1',
          username: userId ? 'user' : 'aaditsh',
          text: 'AI is getting better at everything except the one thing that still decides whether your product works.',
          created_at: '2024-01-15T10:30:00Z',
          sentiment: 0.2,
          emotion: 'excited',
          categories: ['tech', 'AI'],
        },
        {
          tweet_id: '2',
          user_id: userId || '2',
          username: userId ? 'user' : 'elonmusk',
          text: 'The future of transportation is electric and autonomous.',
          created_at: '2024-01-15T09:15:00Z',
          sentiment: 0.3,
          emotion: 'excited',
          categories: ['tech', 'transportation'],
        },
        {
          tweet_id: '3',
          user_id: userId || '3',
          username: userId ? 'user' : 'sama',
          text: 'Building AGI requires careful consideration of safety and alignment.',
          created_at: '2024-01-15T08:00:00Z',
          sentiment: 0.1,
          emotion: 'neutral',
          categories: ['AI', 'safety'],
        },
        {
          tweet_id: '4',
          user_id: userId || '4',
          username: userId ? 'user' : 'levelsio',
          text: 'Shipped a new feature today. Always satisfying to see users engage with something you built.',
          created_at: '2024-01-15T07:45:00Z',
          sentiment: 0.4,
          emotion: 'happy',
          categories: ['startups', 'product'],
        },
        {
          tweet_id: '5',
          user_id: userId || '5',
          username: userId ? 'user' : 'paulg',
          text: 'The best startups are built by people who are obsessed with solving a problem.',
          created_at: '2024-01-15T06:30:00Z',
          sentiment: 0.25,
          emotion: 'excited',
          categories: ['startups', 'philosophy'],
        },
      ];
      
      // Filter by userId if provided
      const filteredTweets = userId 
        ? mockTweets.filter(t => t.user_id === userId)
        : mockTweets;
      
      setTweets(filteredTweets);
    } catch (error) {
      console.error('Failed to fetch tweets:', error);
      setTweets([]);
    } finally {
      setLoading(false);
    }
  };

  const getSentimentColor = (sentiment?: number) => {
    if (!sentiment) return 'text-gray-500';
    if (sentiment > 0.3) return 'text-green-500';
    if (sentiment < -0.3) return 'text-red-500';
    return 'text-yellow-500';
  };

  const getEmotionBadge = (emotion?: string) => {
    if (!emotion) return null;
    const colors: { [key: string]: string } = {
      happy: 'bg-yellow-500/20 text-yellow-500',
      sad: 'bg-blue-500/20 text-blue-500',
      angry: 'bg-red-500/20 text-red-500',
      neutral: 'bg-gray-500/20 text-gray-500',
      excited: 'bg-purple-500/20 text-purple-500',
      calm: 'bg-cyan-500/20 text-cyan-500',
    };
    return (
      <span className={`px-2 py-1 rounded text-xs ${colors[emotion.toLowerCase()] || colors.neutral}`}>
        {emotion}
      </span>
    );
  };

  return (
    <div className="h-full flex flex-col bg-white rounded-lg border border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">Real-Time Tweet Feed</h2>
        <p className="text-sm text-gray-600">
          {realTime ? 'Live updates every 5s' : 'Static feed'}
        </p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading && tweets.length === 0 ? (
          <div className="text-center text-gray-400 py-8">Loading tweets...</div>
        ) : tweets.length === 0 ? (
          <div className="text-center text-gray-400 py-8">No tweets found</div>
        ) : (
          tweets.map((tweet) => (
            <div
              key={tweet.tweet_id}
              className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">@{tweet.username}</span>
                  <span className="text-xs text-gray-500">{tweet.created_at}</span>
                </div>
                <div className="flex gap-2">
                  {getEmotionBadge(tweet.emotion)}
                  {tweet.sentiment !== undefined && (
                    <span className={`text-xs ${getSentimentColor(tweet.sentiment)}`}>
                      {tweet.sentiment > 0 ? '+' : ''}{tweet.sentiment.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
              
              <p className="text-gray-900 text-sm mb-2">{tweet.text}</p>
              
              {tweet.categories && tweet.categories.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {tweet.categories.map((cat, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

