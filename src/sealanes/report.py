"""Two charts and an Excel workbook with live formulas."""
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

from . import model

SEA, RED, INK = "#0b6b70", "#d6382b", "#10292c"


def charts(c, rows, s):
    plt.rcParams.update({"font.size": 12, "axes.spines.top": False, "axes.spines.right": False, "text.color": INK})
    base = next(r for r in rows if (r["from"], r["to"]) == ("Nhava Sheva", "Houston"))["usual"]
    xs = [i / 10 for i in range(5, 81)]
    fig, ax = plt.subplots(figsize=(9, 4.6))
    for key, col, name in (("direct_cost", RED, "Every order comes from India"), ("hub_cost", SEA, "Stock kept in Houston")):
        ys = [model.compare(base, {**c, "use_t": x})[key] / (c["customers"] * x * 12) for x in xs]
        ax.plot(xs, ys, color=col, lw=3)
        ax.annotate(name, (xs[-1], ys[-1]), xytext=(-6, 9), textcoords="offset points", ha="right", color=col, weight="bold")
    b = model.break_even_use(base, c)
    ax.axvline(b, color=INK, ls=":", lw=1.5)
    ax.text(b + .1, ax.get_ylim()[1] * .9, f"They cost the same\nnear {b:.1f} t a month")
    ax.set(xlabel="Tonnes each customer uses a month", ylabel="Dollars a tonne", ylim=(0, None))
    ax.set_title("A US warehouse suits small buyers", loc="left", weight="bold", fontsize=15)
    fig.tight_layout(); fig.savefig("assets/break_even.png", dpi=140); plt.close(fig)


def workbook(c, rows):
    wb = Workbook(); a = wb.active; a.title = "Assumptions"
    a.append(["Change the yellow cells", ""]); a["A1"].font = Font(bold=True, size=13)
    keys = [k for k, v in c.items() if not isinstance(v, dict)]
    for i, k in enumerate(keys, 2):
        a.cell(i, 1, k.replace("_", " ")); a.cell(i, 2, c[k]).fill = PatternFill("solid", fgColor="FFE98A")
    A = {k: f"Assumptions!$B${i}" for i, k in enumerate(keys, 2)}
    w = wb.create_sheet("Lanes")
    w.append(["From", "To", "Nautical miles", "Miles, Suez closed", "Trip days", "Trip days, Suez closed", "Direct cost a year", "US warehouse cost a year", "Cheaper"])
    use, sd = f"{A['use_t']}/30", f"({A['swing']}*{A['use_t']}/SQRT(30))"
    for i, r in enumerate(rows, 2):
        def trip(col):
            return f"={A['before_sailing_days']}+{col}{i}/({A['ship_knots']}*24)+{A['after_arrival_days']}"
        n, z, dl = A["customers"], A["z"], A["delay_sd_days"]
        money = f"{A['price']}*{A['hold']}"
        own = f"({A['container_t']}/2+{z}*SQRT(E{i}*{sd}^2+({use}*{dl})^2))"
        hub = f"({A['container_t']}/2+{z}*SQRT(E{i}*{n}*{sd}^2+({n}*{use}*{dl})^2))"
        shelf = f"{n}*({A['truck_lot_t']}/2+{z}*SQRT({A['truck_days']})*{sd})"
        w.append([r["from"], r["to"], r["usual"], r["no_suez"], trip("C"), trip("D"), f"={n}*{own}*{money}",
                  f"=({hub}+{shelf})*{money}+{hub}*{A['store']}*12+{n}*{A['use_t']}*12*{A['deliver']}",
                  f'=IF(H{i}<G{i},"US warehouse","Direct")'])
        for col, f in zip("CDEFGH", ["#,##0"] * 2 + ["0"] * 2 + ["$#,##0"] * 2):
            w[f"{col}{i}"].number_format = f
    for x in w[1]: x.font = Font(bold=True)
    w.freeze_panes = "C2"
    a.column_dimensions["A"].width = 26
    for col in "ABCDEFGHI": w.column_dimensions[col].width = 21
    wb.save("reports/lanes.xlsx")
