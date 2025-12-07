'use client';

import { useMemo, useRef, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import * as THREE from 'three';

// Dynamically import to avoid SSR issues
const ForceGraph3D = dynamic(() => import('react-force-graph-3d').then((mod) => mod.default), {
  ssr: false,
});

// Dynamically import UnrealBloomPass
const loadUnrealBloomPass = async () => {
  const { UnrealBloomPass } = await import('three/examples/jsm/postprocessing/UnrealBloomPass.js');
  return UnrealBloomPass;
};

interface User {
  id: string;
  username: string;
  followers_count: number;
  following_count: number;
  embedding?: number[];
  sentiment?: number;
  emotion?: string;
  categories?: string[];
}

interface Edge {
  source: string;
  target: string;
  weight: number;
}

interface UserGraph3DProps {
  selectedUserId?: string;
  onUserSelect?: (userId: string) => void;
}

export default function UserGraph3D({ selectedUserId, onUserSelect }: UserGraph3DProps) {
  const fgRef = useRef<any>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<any>(null);
  const [clickedNode, setClickedNode] = useState<any>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Generate random connected graph with clusters
  const graphData = useMemo(() => {
    // Generate many nodes organized into clusters
    const numClusters = 5;
    const nodesPerCluster = 20;
    const numNodes = numClusters * nodesPerCluster;
    const emotions = ['happy', 'excited', 'neutral', 'calm', 'sad', 'angry'];
    const categories = ['tech', 'AI', 'startups', 'philosophy', 'investing', 'marketing'];
    
    // Create nodes organized into clusters
    const nodes: any[] = [];
    let nodeId = 0;
    
    for (let clusterId = 0; clusterId < numClusters; clusterId++) {
      // Cluster center position
      const clusterAngle = (clusterId / numClusters) * Math.PI * 2;
      const clusterRadius = 150;
      const clusterX = Math.cos(clusterAngle) * clusterRadius;
      const clusterY = Math.sin(clusterAngle) * clusterRadius;
      const clusterZ = (clusterId % 3 - 1) * 50;
      
      // Create nodes in this cluster
      for (let i = 0; i < nodesPerCluster; i++) {
        // Position nodes around cluster center with some spread
        const spread = 30;
        const angle = (i / nodesPerCluster) * Math.PI * 2;
        const radius = Math.random() * spread;
        
        nodes.push({
          id: nodeId.toString(),
          name: `user_${nodeId}`,
          cluster: clusterId,
          emotion: emotions[Math.floor(Math.random() * emotions.length)],
          followers_count: Math.floor(Math.random() * 1000000) + 1000,
          // Initial position around cluster center
          x: clusterX + Math.cos(angle) * radius,
          y: clusterY + Math.sin(angle) * radius,
          z: clusterZ + (Math.random() - 0.5) * 20,
        });
        nodeId++;
      }
    }

    // Create links: strong connections within clusters, weaker between clusters
    const links: any[] = [];
    
    // Within-cluster connections (dense)
    for (let clusterId = 0; clusterId < numClusters; clusterId++) {
      const clusterStart = clusterId * nodesPerCluster;
      const clusterEnd = clusterStart + nodesPerCluster;
      
      // Each node in cluster connects to several other nodes in same cluster
      for (let i = clusterStart; i < clusterEnd; i++) {
        // Connect to 3-5 other nodes in the same cluster
        const numConnections = 3 + Math.floor(Math.random() * 3);
        const connected = new Set<number>();
        
        for (let j = 0; j < numConnections; j++) {
          let target = clusterStart + Math.floor(Math.random() * nodesPerCluster);
          if (target === i || connected.has(target)) {
            target = clusterStart + ((target - clusterStart + 1) % nodesPerCluster);
          }
          connected.add(target);
          
          links.push({
            source: i.toString(),
            target: target.toString(),
            value: 0.8 + Math.random() * 0.2, // Strong connections within cluster
          });
        }
      }
    }
    
    // Between-cluster connections (sparse)
    for (let clusterId = 0; clusterId < numClusters; clusterId++) {
      const clusterStart = clusterId * nodesPerCluster;
      // Each cluster connects to 1-2 nodes in each other cluster
      for (let otherClusterId = 0; otherClusterId < numClusters; otherClusterId++) {
        if (otherClusterId === clusterId) continue;
        
        const otherClusterStart = otherClusterId * nodesPerCluster;
        const numBridgeConnections = 1 + Math.floor(Math.random() * 2);
        
        for (let i = 0; i < numBridgeConnections; i++) {
          const sourceNode = clusterStart + Math.floor(Math.random() * nodesPerCluster);
          const targetNode = otherClusterStart + Math.floor(Math.random() * nodesPerCluster);
          
          links.push({
            source: sourceNode.toString(),
            target: targetNode.toString(),
            value: 0.3 + Math.random() * 0.2, // Weaker connections between clusters
          });
        }
      }
    }
    
    // Ensure graph is connected (each node connects to at least one previous node)
    for (let id = 1; id < numNodes; id++) {
      const hasConnection = links.some(link => 
        link.source === id.toString() || link.target === id.toString()
      );
      if (!hasConnection) {
        links.push({
          source: id.toString(),
          target: Math.round(Math.random() * (id - 1)).toString(),
          value: 0.5,
        });
      }
    }

    return { nodes, links };
  }, []);

  const getEmotionColor = (emotion: string): string => {
    const colorMap: { [key: string]: string } = {
      happy: '#ffff00',
      sad: '#0000ff',
      angry: '#ff0000',
      neutral: '#888888',
      excited: '#ff00ff',
      calm: '#00ffff',
    };
    return colorMap[emotion.toLowerCase()] || '#ffffff';
  };

  // Configure force simulation and bloom postprocessing
  useEffect(() => {
    if (fgRef.current && isMounted) {
      const fg = fgRef.current;
      
      // Strong repulsion between nodes (negative = repulsion)
      // Increased for more nodes
      fg.d3Force('charge')?.strength(-500);
      
      // Link distance - how far connected nodes should be
      fg.d3Force('link')?.distance((link: any) => 50 + (1 - link.value) * 30);
      
      // Link strength - how strong the connection is
      fg.d3Force('link')?.strength((link: any) => link.value * 0.5);
      
      // Center force - keep graph centered (weaker)
      fg.d3Force('center')?.strength(0.1);

      // Add lighting for emissive materials
      const scene = fg.scene();
      if (scene) {
        // Add ambient light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
        scene.add(ambientLight);
        
        // Add directional light
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.3);
        directionalLight.position.set(50, 50, 50);
        scene.add(directionalLight);
      }

      // Try to add bloom immediately (may not work if graph not ready)
      setTimeout(() => {
        loadUnrealBloomPass().then((UnrealBloomPass) => {
          try {
            const resolution = new THREE.Vector2(window.innerWidth, window.innerHeight);
            const bloomPass = new UnrealBloomPass(
              resolution,
              2.0,
              0.4,
              0.85
            );
            
            if (fg && typeof fg.postProcessingComposer === 'function') {
              const composer = fg.postProcessingComposer();
              if (composer) {
                composer.addPass(bloomPass);
                console.log('Bloom added in useEffect');
              }
            }
          } catch (err) {
            console.error('Error adding bloom in useEffect:', err);
          }
        });
      }, 500);
    }
  }, [isMounted, graphData]);

  // Handle node click - show tooltip instead of teleporting
  const handleNodeClick = (node: any, event: any) => {
    setClickedNode(node);
    // Get mouse position for tooltip
    if (event && event.clientX && event.clientY) {
      setTooltipPosition({ x: event.clientX, y: event.clientY });
    }
    onUserSelect?.(node.id);
  };

  if (!isMounted) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <p className="text-gray-600">Loading 3D graph...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      {/* Hover Tooltip */}
      {hoveredNode && (
        <div
          className="absolute z-50 pointer-events-none"
          style={{
            left: `${tooltipPosition.x + 15}px`,
            top: `${tooltipPosition.y - 15}px`,
          }}
        >
          <div className="bg-black/90 backdrop-blur-sm text-white rounded-lg px-4 py-3 shadow-xl border border-white/20 min-w-[200px]">
            <div className="font-semibold text-lg mb-1">{hoveredNode.name}</div>
            <div className="text-sm space-y-1">
              <div className="flex items-center gap-2">
                <span className="opacity-70">Emotion:</span>
                <span className="font-medium capitalize">{hoveredNode.emotion}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="opacity-70">Followers:</span>
                <span className="font-medium">{hoveredNode.followers_count.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="opacity-70">Cluster:</span>
                <span className="font-medium">{hoveredNode.cluster}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Click Tooltip */}
      {clickedNode && (
        <div
          className="absolute z-50"
          style={{
            left: `${tooltipPosition.x + 15}px`,
            top: `${tooltipPosition.y - 15}px`,
          }}
        >
          <div className="bg-black/95 backdrop-blur-sm text-white rounded-lg px-6 py-4 shadow-2xl border border-white/30 min-w-[280px] max-w-[400px]">
            <div className="flex items-center justify-between mb-3">
              <div className="font-bold text-xl">{clickedNode.name}</div>
              <button
                onClick={() => setClickedNode(null)}
                className="text-white/70 hover:text-white text-xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="opacity-70">Emotion:</span>
                <span className="font-semibold capitalize flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: getEmotionColor(clickedNode.emotion) }}
                  />
                  {clickedNode.emotion}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="opacity-70">Followers:</span>
                <span className="font-semibold">{clickedNode.followers_count.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="opacity-70">Cluster:</span>
                <span className="font-semibold">{clickedNode.cluster}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="opacity-70">Node ID:</span>
                <span className="font-mono text-xs">{clickedNode.id}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <ForceGraph3D
        ref={fgRef}
        graphData={graphData}
        nodeLabel={(node: any) => {
          return `
            <div style="
              background: rgba(0, 0, 0, 0.9);
              color: white;
              padding: 8px 12px;
              border-radius: 6px;
              font-size: 12px;
              border: 1px solid rgba(255, 255, 255, 0.2);
              backdrop-filter: blur(10px);
            ">
              <div style="font-weight: 600; margin-bottom: 4px;">${node.name}</div>
              <div style="font-size: 11px; opacity: 0.8;">
                ${node.emotion} • ${node.followers_count.toLocaleString()} followers
              </div>
            </div>
          `;
        }}
        nodeColor={(node: any) => getEmotionColor(node.emotion)}
        nodeVal={(node: any) => 1 + (node.followers_count / 20000)}
        linkColor={() => 'rgba(255, 255, 255, 0.6)'}
        linkWidth={(link: any) => link.value * 2}
        linkOpacity={0.6}
        backgroundColor="#000000"
        showNavInfo={false}
        // Force simulation parameters
        cooldownTicks={200}
        warmupTicks={100}
        onNodeClick={handleNodeClick}
        onNodeHover={(node: any, prevNode: any) => {
          setHoveredNode(node);
          if (node && typeof window !== 'undefined') {
            // Update tooltip position on mouse move
            const updateTooltip = (e: MouseEvent) => {
              setTooltipPosition({ x: e.clientX, y: e.clientY });
            };
            window.addEventListener('mousemove', updateTooltip);
            return () => {
              window.removeEventListener('mousemove', updateTooltip);
            };
          }
        }}
        onBackgroundClick={() => {
          setClickedNode(null);
        }}
        onEngineStop={() => {
          // Add bloom after engine stops (graph is initialized)
          if (fgRef.current && !fgRef.current._bloomAdded) {
            fgRef.current._bloomAdded = true;
            setTimeout(() => {
              loadUnrealBloomPass().then((UnrealBloomPass) => {
                try {
                  const resolution = new THREE.Vector2(window.innerWidth, window.innerHeight);
                  const bloomPass = new UnrealBloomPass(
                    resolution,
                    2.0,
                    0.4,
                    0.85
                  );
                  
                  const fg = fgRef.current;
                  // Try to access postProcessingComposer
                  if (fg && typeof fg.postProcessingComposer === 'function') {
                    const composer = fg.postProcessingComposer();
                    if (composer) {
                      composer.addPass(bloomPass);
                      console.log('Bloom added successfully');
                    }
                  }
                } catch (err) {
                  console.error('Error adding bloom:', err);
                }
              });
            }, 100);
          }
        }}
        nodeThreeObject={(node: any) => {
          const color = getEmotionColor(node.emotion);
          const size = 0.5 + (node.followers_count / 80000);
          
          // Create sphere with emissive material for bloom
          const geometry = new THREE.SphereGeometry(size, 16, 16);
          const material = new THREE.MeshStandardMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 2.0, // Make it glow brightly
            metalness: 0,
            roughness: 0.1,
          });
          const sphere = new THREE.Mesh(geometry, material);
          
          return sphere;
        }}
        nodeThreeObjectExtend={true}
        onNodeRightClick={(node: any) => {
          // Prevent context menu
        }}
        onNodeDragEnd={(node: any) => {
          // Update position after drag
          node.fx = node.x;
          node.fy = node.y;
          node.fz = node.z;
        }}
      />
    </div>
  );
}
