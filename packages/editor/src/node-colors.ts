/** The colour of each point of a path, by its place in the path: they go round when there are more points than colours. */
const NODE_COLORS = ["#38bdf8", "#f472b6", "#a78bfa", "#fb923c", "#2dd4bf", "#facc15", "#e879f9", "#a3e635"];

export const nodeColor = (index: number) => NODE_COLORS[index % NODE_COLORS.length];
