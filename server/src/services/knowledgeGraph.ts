import { ConceptNode } from '../types/index.js';

export const CS_KNOWLEDGE_GRAPH: ConceptNode[] = [
  { id: '1', name: 'Variables', prerequisites: [], relatedConcepts: ['Data Types'], difficulty: 'low', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '2', name: 'Data Types', prerequisites: ['Variables'], relatedConcepts: [], difficulty: 'low', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '3', name: 'Arrays', prerequisites: ['Data Types'], relatedConcepts: ['Linked Lists', 'Strings'], difficulty: 'medium', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '4', name: 'Strings', prerequisites: ['Arrays'], relatedConcepts: [], difficulty: 'medium', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '5', name: 'Linked Lists', prerequisites: ['Arrays'], relatedConcepts: ['Trees'], difficulty: 'medium', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '6', name: 'Stacks', prerequisites: ['Arrays', 'Linked Lists'], relatedConcepts: ['Queues'], difficulty: 'medium', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '7', name: 'Queues', prerequisites: ['Arrays', 'Linked Lists'], relatedConcepts: ['Stacks'], difficulty: 'medium', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '8', name: 'Trees', prerequisites: ['Linked Lists'], relatedConcepts: ['Graphs', 'Binary Search Trees'], difficulty: 'high', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '9', name: 'Binary Search Trees', prerequisites: ['Trees'], relatedConcepts: ['Searching'], difficulty: 'high', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '10', name: 'Tree Traversal', prerequisites: ['Trees'], relatedConcepts: ['Recursion'], difficulty: 'high', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '11', name: 'Functions', prerequisites: ['Variables'], relatedConcepts: ['Recursion'], difficulty: 'low', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '12', name: 'Recursion', prerequisites: ['Functions'], relatedConcepts: ['Dynamic Programming', 'Tree Traversal'], difficulty: 'high', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '13', name: 'Dynamic Programming', prerequisites: ['Recursion'], relatedConcepts: [], difficulty: 'high', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '14', name: 'Graphs', prerequisites: ['Trees'], relatedConcepts: ['Graph Traversal'], difficulty: 'high', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '15', name: 'Graph Traversal (BFS/DFS)', prerequisites: ['Graphs'], relatedConcepts: ['Queues', 'Stacks'], difficulty: 'high', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '16', name: 'Sorting', prerequisites: ['Arrays'], relatedConcepts: ['Searching'], difficulty: 'medium', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '17', name: 'Searching', prerequisites: ['Arrays'], relatedConcepts: ['Sorting', 'Hash Tables'], difficulty: 'medium', commonMisconceptions: [], subject: 'Computer Science' },
  { id: '18', name: 'Hash Tables', prerequisites: ['Arrays'], relatedConcepts: ['Searching'], difficulty: 'medium', commonMisconceptions: [], subject: 'Computer Science' },
];

export function getConceptNode(name: string): ConceptNode | undefined {
  return CS_KNOWLEDGE_GRAPH.find(n => n.name.toLowerCase() === name.toLowerCase());
}

export function getPrerequisites(topic: string): string[] {
  const node = getConceptNode(topic);
  if (!node) return [];
  
  const prereqs = new Set<string>();
  const stack = [...node.prerequisites];
  
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (!prereqs.has(current)) {
      prereqs.add(current);
      const currentNode = getConceptNode(current);
      if (currentNode) {
        stack.push(...currentNode.prerequisites);
      }
    }
  }
  
  return Array.from(prereqs);
}

export function getRelatedConcepts(topic: string): string[] {
  const node = getConceptNode(topic);
  return node ? node.relatedConcepts : [];
}

export function getNextTopics(topic: string): string[] {
  return CS_KNOWLEDGE_GRAPH
    .filter(n => n.prerequisites.some(p => p.toLowerCase() === topic.toLowerCase()))
    .map(n => n.name);
}

export function getLearningPath(from: string, to: string): string[] {
  // Simple BFS for shortest path
  const queue: { node: string, path: string[] }[] = [{ node: from, path: [from] }];
  const visited = new Set<string>([from.toLowerCase()]);
  
  while (queue.length > 0) {
    const { node, path } = queue.shift()!;
    
    if (node.toLowerCase() === to.toLowerCase()) {
      return path;
    }
    
    const currentNode = getConceptNode(node);
    if (currentNode) {
      // Allow moving through prerequisites, next topics, and related concepts
      const neighbors = [
        ...currentNode.prerequisites,
        ...getNextTopics(node),
        ...currentNode.relatedConcepts
      ];
      
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor.toLowerCase())) {
          visited.add(neighbor.toLowerCase());
          queue.push({ node: neighbor, path: [...path, neighbor] });
        }
      }
    }
  }
  
  return [];
}

export function getTopicDifficulty(topic: string): 'low' | 'medium' | 'high' {
  const node = getConceptNode(topic);
  return node ? node.difficulty : 'medium';
}

export function getAllConcepts(): ConceptNode[] {
  return CS_KNOWLEDGE_GRAPH;
}
