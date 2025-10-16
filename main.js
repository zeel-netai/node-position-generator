import data from "./response.json" with { type: "json" };
import * as d3 from "d3";
import { writeFile } from "fs/promises";

const width = 750;
const height = 550;

let nodesData = data.node;
let linksData = data.devicelinks;
let nodePositions = {};

const isCoordinatesConsidered = true;

function filterValidLinks(devicelinks, nodes) {
  const validIds = new Set(nodes.map((node) => node.id));
  return devicelinks.filter(
    (link) => validIds.has(link.source) && validIds.has(link.target)
  );
}

const main = async () => {
  linksData = filterValidLinks(linksData, nodesData);

  const fn = isCoordinatesConsidered
    ? getNodePositionsByCoordinates
    : getPostionsOfNodes;
  await fn();
  await fn(true);

  nodePositions = Object.entries(nodePositions).map(([id, val]) => ({
    id,
    ...val,
  }));
  const jsonData = JSON.stringify(nodePositions);
  try {
    console.log("JSON file has been saved!");
    await writeFile("node-position.json", jsonData, "utf8");
  } catch (err) {
    console.error("Error writing file", err);
  }
};

main();

function clusterNodes(nodes, distanceThreshold) {
  const clusters = [];
  const visited = new Set();

  nodes.forEach((node, i) => {
    if (visited.has(i)) return;

    const cluster = [node];
    visited.add(i);

    nodes.forEach((other, j) => {
      if (!visited.has(j)) {
        const dx = node.x - other.x;
        const dy = node.y - other.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < distanceThreshold) {
          cluster.push(other);
          visited.add(j);
        }
      }
    });

    clusters.push(cluster);
  });

  return clusters;
}

function getNodePositionsByCoordinates(isForLargeFontSize = false) {
  return new Promise((resolve) => {
    const projection = d3
      .geoMercator()
      .scale(150)
      .translate([width / 2, height / 2]);

    nodesData = nodesData.map((n) => {
      const lat = n.deviceLatitude ? +n.deviceLatitude : 0;
      const lon = n.deviceLongitude ? +n.deviceLongitude : 0;
      const [x, y] = projection([lon, lat]);
      return { ...n, x, y, latX: x, latY: y };
    });

    const clusters = clusterNodes(nodesData, 10);

    // compute cluster centers
    const clusterCenters = clusters.map((cluster) => {
      const cx = d3.mean(cluster, (n) => n.x);
      const cy = d3.mean(cluster, (n) => n.y);
      return { x: cx, y: cy, cluster };
    });

    // spread clusters apart
    const clusterSim = d3
      .forceSimulation(clusterCenters)
      .force("collide", d3.forceCollide(isForLargeFontSize ? 450 : 300))
      .stop();
    for (let i = 0; i < 200; i++) clusterSim.tick();

    // arrange nodes inside each cluster
    const updatedNodes = [];
    clusterCenters.forEach((center) => {
      const cluster = center.cluster;
      const clusterRadius = Math.max(
        100,
        cluster.length * (isForLargeFontSize ? 55 : 40)
      );

      // Find geographic "true" cluster center
      const geoCx = d3.mean(cluster, (n) => n.latX);
      const geoCy = d3.mean(cluster, (n) => n.latY);

      // Compute offsets relative to geographic center
      cluster.forEach((node) => {
        node.offsetX = node.latX - geoCx;
        node.offsetY = node.latY - geoCy;
      });

      // Scale offsets so all nodes fit within clusterRadius
      const maxOffset =
        d3.max(cluster, (n) => Math.sqrt(n.offsetX ** 2 + n.offsetY ** 2)) || 1;
      cluster.forEach((node) => {
        const scaledX = (node.offsetX / maxOffset) * (clusterRadius * 0.7);
        const scaledY = (node.offsetY / maxOffset) * (clusterRadius * 0.7);
        // Apply cluster center translation
        node.x = center.x + scaledX;
        node.y = center.y + scaledY;
      });

      // Run mini simulation only for collision spacing
      const miniSim = d3
        .forceSimulation(cluster)
        .force("collide", d3.forceCollide(isForLargeFontSize ? 90 : 75)) // 150px min spacing
        .stop();

      for (let i = 0; i < 200; i++) {
        miniSim.tick();
        // Keep inside circular boundary
        cluster.forEach((node) => {
          const dx = node.x - center.x;
          const dy = node.y - center.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > clusterRadius) {
            const scale = clusterRadius / dist;
            node.x = center.x + dx * scale;
            node.y = center.y + dy * scale;
          }
        });
      }

      updatedNodes.push(...cluster);
    });

    updatedNodes.forEach(({ x, y, id }) => {
      const pos = isForLargeFontSize ? { lx: x, ly: y } : { x, y };
      nodePositions[id] = nodePositions[id]
        ? { ...nodePositions[id], ...pos }
        : pos;
    });
    resolve();
  });
}

function getPostionsOfNodes(isForLargeFontSize = false) {
  return new Promise((resolve) => {
    const simulation = d3
      .forceSimulation(nodesData)
      .force("charge", d3.forceManyBody().strength(-600))
      .force(
        "link",
        d3
          .forceLink(linksData)
          .id((d) => d.id)
          .distance(150)
          .strength(0.1)
      )
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("x", d3.forceX(width / 2).strength(0.2))
      .force("y", d3.forceY(height / 2).strength(0.2))
      .force(
        "collide",
        d3.forceCollide(isForLargeFontSize ? 175 : 50).strength(0.1)
      );

    for (let i = 0; i < 200; i++) simulation.tick();

    simulation.on("end", async () => {
      nodesData.forEach(({ x, y, id }) => {
        const pos = isForLargeFontSize ? { lx: x, ly: y } : { x, y };
        nodePositions[id] = nodePositions[id]
          ? { ...nodePositions[id], ...pos }
          : pos;
      });
      resolve();
    });
  });
}
