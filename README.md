# 💡 Node Position Generator

A Node.js script that generates optimized 2D positions for network nodes and their connections using D3.js force-directed graph algorithms. This tool is designed for visualizing network topologies with geographic coordinates or abstract layouts.

## 🔍 Overview

This script processes network topology data (nodes and device links) and generates optimal 2D positions for visualization. It supports two positioning modes:

- **Geographic-based positioning**: Uses latitude/longitude coordinates with intelligent clustering
- **Force-directed positioning**: Uses physics-based simulation for abstract network layouts

The script generates positions for both regular and large font size displays, outputting coordinates to a JSON file.

## ✨ Features

- **Dual Positioning Modes**

  - Geographic projection using D3's Mercator projection
  - Force-directed graph layout with customizable physics

- **Intelligent Clustering**

  - Automatically groups nearby nodes based on geographic proximity
  - Prevents node overlap with collision detection
  - Maintains relative geographic positions within clusters

- **Adaptive Spacing**

  - Generates two sets of coordinates: standard (`x`, `y`) and large font (`lx`, `ly`)
  - Adjustable collision radii for different display sizes
  - Cluster-based spacing optimization

- **Link Validation**
  - Filters invalid connections
  - Ensures all links reference existing nodes

## 📦 Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd node-position-generator
```

2. Install dependencies:

```bash
npm install
```

## 🚀 Usage

1. **Prepare your data**: Create or update `response.json` with your network topology:

```json
{
  "node": [
    {
      "id": "node1",
      "deviceLatitude": "40.7128",
      "deviceLongitude": "-74.0060"
    }
  ],
  "devicelinks": [
    {
      "source": "node1",
      "target": "node2"
    }
  ]
}
```

2. **Configure positioning mode**: Edit `main.js` line 12:

```javascript
const isCoordinatesConsidered = true; // Use geographic coordinates
// or
const isCoordinatesConsidered = false; // Use force-directed layout
```

3. **Run the script**:

```bash
node main.js
```

4. **Output**: The script generates `node-position.json` with calculated positions:

```json
[
  {
    "id": "node1",
    "x": 375.2,
    "y": 275.8,
    "lx": 380.5,
    "ly": 280.3
  }
]
```

## ⚙️ How It Works

### Geographic Mode (`getNodePositionsByCoordinates`)

1. **Projection**: Converts latitude/longitude to 2D coordinates using Mercator projection
2. **Clustering**: Groups nodes within 10px distance threshold
3. **Cluster Separation**: Uses force simulation to spread clusters apart (300px/450px spacing)
4. **Internal Layout**: Preserves relative geographic positions within each cluster
5. **Collision Avoidance**: Applies collision forces (75px/90px) to prevent overlap

### Force-Directed Mode (`getPostionsOfNodes`)

1. **Physics Simulation**: Uses D3's force simulation with:
   - **Charge force**: Repels nodes (-600 strength)
   - **Link force**: Attracts connected nodes (150px distance)
   - **Center force**: Keeps graph centered
   - **Collision force**: Prevents overlap (50px/175px radius)
2. **Stabilization**: Runs 200 ticks for layout convergence

## 🔧 Configuration

### Canvas Dimensions

```javascript
const width = 750; // Canvas width in pixels
const height = 550; // Canvas height in pixels
```

### Clustering Distance

```javascript
const clusters = clusterNodes(nodesData, 10); // 10px threshold
```

### Force Parameters

Adjust in `getPostionsOfNodes()`:

- `strength(-600)`: Node repulsion strength
- `distance(150)`: Link distance
- `forceCollide(50)`: Minimum node spacing

## 📄 Output Format

The generated `node-position.json` contains an array of node positions:

| Field | Description                         |
| ----- | ----------------------------------- |
| `id`  | Node identifier                     |
| `x`   | X-coordinate for standard display   |
| `y`   | Y-coordinate for standard display   |
| `lx`  | X-coordinate for large font display |
| `ly`  | Y-coordinate for large font display |

## 📚 Dependencies

- **[D3.js](https://d3js.org/)** (v7.9.0): Data visualization library for force simulations and geographic projections

## 🔬 Technical Details

- **Runtime**: Node.js with ES6 modules
- **Algorithm**: Force-directed graph drawing with geographic constraints
- **Projection**: Mercator (scale: 150)
- **Simulation Iterations**: 200 ticks per layout pass
