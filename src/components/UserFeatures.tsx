'use client';

import { useState, useEffect } from 'react';

interface UserFeatures {
  user_id: string;
  username: string;
  interests: string[];
  sentiment_pattern: {
    average: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    volatility: number;
  };
  emotion_distribution: { [emotion: string]: number };
  category_distribution: { [category: string]: number };
  behavioral_style: string;
  graph_embedding?: number[];
}

interface UserFeaturesProps {
  userId?: string;
}

export default function UserFeatures({ userId }: UserFeaturesProps) {
  const [features, setFeatures] = useState<UserFeatures | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userId) {
      fetchFeatures();
    } else {
      setFeatures(null);
    }
  }, [userId]);

  const fetchFeatures = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      // Use mock data for now
      const mockFeatures: UserFeatures = {
        user_id: userId,
        username: userId === '1' ? 'aaditsh' : userId === '2' ? 'elonmusk' : `user_${userId}`,
        interests: ['AI', 'Technology', 'Startups', 'Innovation'],
        sentiment_pattern: {
          average: 0.2,
          trend: 'increasing',
          volatility: 0.15,
        },
        emotion_distribution: {
          happy: 0.3,
          excited: 0.25,
          neutral: 0.25,
          calm: 0.2,
        },
        category_distribution: {
          tech: 0.4,
          AI: 0.3,
          startups: 0.2,
          innovation: 0.1,
        },
        behavioral_style: 'High engagement, tech-focused content creator with strong interest in AI and startups',
        graph_embedding: Array(128).fill(0).map(() => Math.random() * 0.1 - 0.05),
      };
      
      setFeatures(mockFeatures);
    } catch (error) {
      console.error('Failed to fetch user features:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!userId) {
    return (
      <div className="h-full flex items-center justify-center bg-white rounded-lg border border-gray-200">
        <p className="text-gray-600">Select a user to view features</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white rounded-lg border border-gray-200">
        <p className="text-gray-600">Loading features...</p>
      </div>
    );
  }

  if (!features) {
    return (
      <div className="h-full flex items-center justify-center bg-white rounded-lg border border-gray-200">
        <p className="text-gray-600">No features found</p>
      </div>
    );
  }

  const getSentimentColor = (sentiment: number) => {
    if (sentiment > 0.3) return 'text-green-500';
    if (sentiment < -0.3) return 'text-red-500';
    return 'text-yellow-500';
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return '↗';
      case 'decreasing':
        return '↘';
      default:
        return '→';
    }
  };

  return (
    <div className="h-full flex flex-col bg-white rounded-lg border border-gray-200 overflow-y-auto">
      <div className="p-4 border-b border-gray-200 sticky top-0 bg-white">
        <h2 className="text-xl font-semibold text-gray-900">User Features</h2>
        <p className="text-sm text-gray-600">@{features.username}</p>
      </div>

      <div className="p-4 space-y-6">
        {/* Interests */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Top Interests</h3>
          <div className="flex flex-wrap gap-2">
            {features.interests.map((interest, idx) => (
              <span
                key={idx}
                className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>

        {/* Sentiment Pattern */}
        <div>
          <h3 className="text-sm font-semibold text-gray-300 mb-2">Sentiment Pattern</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Average</span>
              <span className={`font-semibold ${getSentimentColor(features.sentiment_pattern.average)}`}>
                {features.sentiment_pattern.average > 0 ? '+' : ''}
                {features.sentiment_pattern.average.toFixed(3)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Trend</span>
              <span className="text-gray-900">
                {getTrendIcon(features.sentiment_pattern.trend)} {features.sentiment_pattern.trend}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Volatility</span>
              <span className="text-gray-900">{features.sentiment_pattern.volatility.toFixed(3)}</span>
            </div>
          </div>
        </div>

        {/* Emotion Distribution */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Emotion Distribution</h3>
          <div className="space-y-2">
            {Object.entries(features.emotion_distribution)
              .sort(([, a], [, b]) => b - a)
              .map(([emotion, value]) => (
                <div key={emotion}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600 capitalize">{emotion}</span>
                    <span className="text-gray-900">{(value * 100).toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all"
                      style={{ width: `${value * 100}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Category Distribution */}
        <div>
          <h3 className="text-sm font-semibold text-gray-300 mb-2">Category Distribution</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(features.category_distribution)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 10)
              .map(([category, value]) => (
                <div
                  key={category}
                  className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs"
                >
                  {category} ({(value * 100).toFixed(0)}%)
                </div>
              ))}
          </div>
        </div>

        {/* Behavioral Style */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Behavioral Style</h3>
          <p className="text-gray-900 text-sm">{features.behavioral_style}</p>
        </div>

        {/* Graph Embedding Info */}
        {features.graph_embedding && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Graph Embedding</h3>
            <p className="text-gray-600 text-xs">
              Dimension: {features.graph_embedding.length}
            </p>
            <p className="text-gray-600 text-xs mt-1">
              Norm: {Math.sqrt(features.graph_embedding.reduce((sum, val) => sum + val * val, 0)).toFixed(3)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

