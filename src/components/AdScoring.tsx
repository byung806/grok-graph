'use client';

import { useState, useEffect } from 'react';

interface Ad {
  id: string;
  title: string;
  description: string;
  category: string;
  target_emotions?: string[];
  target_categories?: string[];
}

interface AdScore {
  ad_id: string;
  score: number;
  factors: {
    graph_similarity: number;
    emotion_match: number;
    category_match: number;
    sentiment_alignment: number;
  };
  explanation: string;
}

interface AdScoringProps {
  userId?: string;
}

export default function AdScoring({ userId }: AdScoringProps) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [scores, setScores] = useState<{ [adId: string]: AdScore }>({});
  const [loading, setLoading] = useState(false);
  const [selectedAd, setSelectedAd] = useState<string | null>(null);

  useEffect(() => {
    fetchAds();
  }, []);

  useEffect(() => {
    if (userId && ads.length > 0) {
      scoreAds();
    }
  }, [userId, ads]);

  const fetchAds = async () => {
    try {
      // Use mock data directly
      setAds([
        {
          id: '1',
          title: 'Tech Innovation Summit',
          description: 'Join the future of technology',
          category: 'technology',
          target_emotions: ['excited', 'happy'],
          target_categories: ['tech', 'innovation'],
        },
        {
          id: '2',
          title: 'Wellness Retreat',
          description: 'Find your inner peace',
          category: 'lifestyle',
          target_emotions: ['calm', 'happy'],
          target_categories: ['wellness', 'health'],
        },
        {
          id: '3',
          title: 'Financial Planning Guide',
          description: 'Secure your financial future',
          category: 'finance',
          target_emotions: ['neutral', 'calm'],
          target_categories: ['finance', 'investment'],
        },
      ]);
    } catch (error) {
      console.error('Failed to fetch ads:', error);
    }
  };

  const scoreAds = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      // Use mock scores directly
      const mockScores: { [key: string]: AdScore } = {};
      ads.forEach((ad) => {
        // Generate scores based on ad ID for consistency
        const baseScore = ad.id === '1' ? 0.85 : ad.id === '2' ? 0.45 : 0.35;
        mockScores[ad.id] = {
          ad_id: ad.id,
          score: baseScore,
          factors: {
            graph_similarity: baseScore * 0.9,
            emotion_match: baseScore * 1.1,
            category_match: baseScore * 0.95,
            sentiment_alignment: baseScore * 0.9,
          },
          explanation: ad.id === '1' 
            ? "High relevance: User's tech interests and excited emotional state align well with this ad."
            : ad.id === '2'
            ? "Moderate relevance: Some alignment but category mismatch."
            : "Low relevance: Category and emotional state don't align well.",
        };
      });
      setScores(mockScores);
    } catch (error) {
      console.error('Failed to score ads:', error);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score > 0.7) return 'text-green-500';
    if (score > 0.4) return 'text-yellow-500';
    return 'text-red-500';
  };

  const sortedAds = [...ads].sort((a, b) => {
    const scoreA = scores[a.id]?.score || 0;
    const scoreB = scores[b.id]?.score || 0;
    return scoreB - scoreA;
  });

  return (
    <div className="h-full flex flex-col bg-black/50 rounded-lg border border-white/10">
      <div className="p-4 border-b border-white/10">
        <h2 className="text-xl font-semibold text-white">Ad Scoring</h2>
        <p className="text-sm text-gray-400">
          {userId ? 'Personalized ad relevance scores' : 'Select a user to see scores'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="text-center text-gray-400 py-8">Calculating scores...</div>
        ) : sortedAds.length === 0 ? (
          <div className="text-center text-gray-400 py-8">No ads available</div>
        ) : (
          sortedAds.map((ad) => {
            const score = scores[ad.id];
            const isSelected = selectedAd === ad.id;

            return (
              <div
                key={ad.id}
                className={`bg-white/5 rounded-lg p-4 border transition-all cursor-pointer ${
                  isSelected ? 'border-blue-500 bg-white/10' : 'border-white/10 hover:bg-white/10'
                }`}
                onClick={() => setSelectedAd(isSelected ? null : ad.id)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-white mb-1">{ad.title}</h3>
                    <p className="text-sm text-gray-400">{ad.description}</p>
                  </div>
                  {score && (
                    <div className="ml-4 text-right">
                      <div className={`text-2xl font-bold ${getScoreColor(score.score)}`}>
                        {(score.score * 100).toFixed(0)}
                      </div>
                      <div className="text-xs text-gray-400">score</div>
                    </div>
                  )}
                </div>

                {score && isSelected && (
                  <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-400">Graph Similarity:</span>
                        <span className="text-white ml-2">
                          {(score.factors.graph_similarity * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Emotion Match:</span>
                        <span className="text-white ml-2">
                          {(score.factors.emotion_match * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Category Match:</span>
                        <span className="text-white ml-2">
                          {(score.factors.category_match * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Sentiment Alignment:</span>
                        <span className="text-white ml-2">
                          {(score.factors.sentiment_alignment * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">{score.explanation}</p>
                  </div>
                )}

                <div className="flex gap-2 mt-2">
                  <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded">
                    {ad.category}
                  </span>
                  {ad.target_emotions?.map((emotion) => (
                    <span
                      key={emotion}
                      className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded"
                    >
                      {emotion}
                    </span>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

