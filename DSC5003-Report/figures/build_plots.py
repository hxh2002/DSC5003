#!/usr/bin/env python3
"""Generate the vector performance figure from the measured benchmark CSV."""

import csv
from pathlib import Path

import matplotlib as mpl

mpl.use("pdf")
from matplotlib import pyplot as plt
from matplotlib.ticker import NullLocator

HERE = Path(__file__).resolve().parent
BENCHMARK = HERE.parent / "evaluation" / "feed-index-benchmark.csv"
STYLE = {
    "font.family": "STIXGeneral",
    "font.size": 8,
    "axes.labelsize": 8,
    "xtick.labelsize": 8,
    "ytick.labelsize": 8,
    "legend.fontsize": 8,
    "text.color": "#19304B",
    "axes.labelcolor": "#19304B",
    "axes.edgecolor": "#536477",
    "axes.linewidth": 0.6,
    "xtick.color": "#536477",
    "ytick.color": "#536477",
    "pdf.fonttype": 42,
    "pdf.use14corefonts": False,
    "figure.facecolor": "white",
    "savefig.bbox": None,
}


def main():
    with BENCHMARK.open(newline="", encoding="utf-8") as source:
        rows = list(csv.DictReader(source))

    fig = plt.figure(figsize=(3.3, 2.1))
    ax = fig.add_axes((0.175, 0.267, 0.795, 0.585))
    ax.set(xscale="log", yscale="log", xlim=(7200, 810000), ylim=(0.025, 520))
    sizes = sorted({int(row["n"]) for row in rows})
    ax.set_xticks(sizes, [f"{n // 1000}k" for n in sizes])
    ax.set_yticks([0.03, 0.1, 1, 10, 100], ["0.03", "0.1", "1", "10", "100"])
    ax.xaxis.set_minor_locator(NullLocator())
    ax.yaxis.set_minor_locator(NullLocator())
    ax.grid(color="#DCE2E8", linewidth=0.55)
    ax.set_axisbelow(True)
    ax.set_xlabel("Table rows (log scale)", labelpad=2)
    ax.set_ylabel("Execution time (ms, log scale)", labelpad=4)
    ax.tick_params(length=2.3, width=0.6, pad=2)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    variants = (
        ("no_feed_index", "No feed index", "#19304B", "o", "-"),
        ("status_kind_created_desc", "Composite feed index", "#007D78", "s", "--"),
    )
    handles = []
    for key, label, color, marker, line in variants:
        group = sorted(
            (row for row in rows if row["variant"] == key),
            key=lambda row: int(row["n"]),
        )
        x = [int(row["n"]) for row in group]
        medians = [float(row["median_execution_ms"]) for row in group]
        limits = [
            [m - float(row["min_execution_ms"]) for m, row in zip(medians, group)],
            [float(row["max_execution_ms"]) - m for m, row in zip(medians, group)],
        ]
        points = ax.errorbar(
            x, medians, yerr=limits, color=color, linestyle=line,
            marker=marker, markersize=3.4, linewidth=1.1,
            elinewidth=0.65, capsize=2, capthick=0.65,
        )
        points.lines[0].set_label(label)
        handles.append(points.lines[0])
        for n, median in zip(x, medians):
            offset = (0, -7) if key == "no_feed_index" else (0, 9)
            alignment = "top" if key == "no_feed_index" else "bottom"
            ax.annotate(
                f"{median:.3f}", (n, median), xytext=offset,
                textcoords="offset points", ha="center", va=alignment, color=color,
            )

    fig.legend(
        handles=handles, loc="upper center", bbox_to_anchor=(0.55, 0.985),
        ncol=2, frameon=False, handlelength=2.3, columnspacing=1.5,
        borderaxespad=0,
    )
    fig.text(0.175, 0.034, "Points: median; whiskers: min-max.", color="#536477")
    fig.savefig(
        HERE / "feed-latency.pdf", format="pdf",
        metadata={"CreationDate": None, "ModDate": None},
    )
    plt.close(fig)


if __name__ == "__main__":
    with mpl.rc_context(STYLE):
        main()
