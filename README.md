# Chemical sea lanes

> **Ship each order from India, or keep stock in the US?** A US warehouse is cheaper until a customer buys about 2.7 tonnes a month.

**A US factory buys a chemical made in India. Should each order sail from India, or should stock wait in a US warehouse?**

Run a 3D quay for 32 weeks, then make the decision on a globe with measured sea routes for 20 port pairs.

**[Open the live page](https://harshpaswanpro.github.io/chemical-sea-lanes/)**

![A quay at sunrise with blue drums, and ships coming in](assets/quay.jpg)

## What it found

Base case: ten customers, each using 2 tonnes a month, Nhava Sheva to Houston.

**1. The warehouse suits small buyers.** It costs about $36,100 a year against $42,200 for shipping every order. Above about 2.7 tonnes a month for each customer, shipping direct is cheaper.

**2. Fewer tonnes sit still.** The warehouse plan holds about 39 tonnes in total, against 113. Customers wait about 3 days instead of 42.

**3. Uncertain ships matter more than longer trips.** Closing Suez adds about 7 days, but Houston's safety stock only rises from 5.8 to 5.9 tonnes. If arrival dates become twice as uncertain, it rises to 9.5. The longer trip still hurts in another way: about 4.6 more tonnes are at sea at any time.

**4. The answer depends on delivery cost.** At $40 a tonne for small-lot delivery the switching point is about 4.7 tonnes a month. At $100 it is 1.9. Get this quote first.

![Cost per tonne under each plan](assets/break_even.png)

I also ran the warehouse one day at a time for 500 simulated years. It met 99.7% of demand on time and was empty 1.4 days a year.

## What you can do on the page

- **Run the quay.** Every two weeks, order nothing, one container or two. Ships come in over the horizon and can be early or late. At the end, compare yourself with the model's ordering rule, which had the same ships and the same orders
- **Go to the globe.** Click ports, close the Suez Canal and see the route go around Africa
- Move five sliders to your own numbers

![Two ships at sea and 17 tonnes on the quay](assets/play.jpg)
![The route around Africa when Suez is closed](assets/globe.jpg)

It works on a phone, by keyboard and with reduced motion.

## What is real and what is a guess

| Real | My guesses, in [`config.yml`](config.yml) |
|---|---|
| Sea distances, from the open [searoute](https://github.com/genthalili/searoute-py) network | Price, customer use, delay spread, ship speed, port days, rent, delivery cost |
| Coastlines, from Natural Earth | |

- Ocean freight, duty and money tied up at sea are left out, because both plans pay them.
- Direct orders are full 20-tonne containers. Smaller shared loads could narrow the gap.
- Rules for storing dangerous goods are not covered. They could rule out a warehouse.
- Delays are drawn from a bell curve. Real delays have more very late ships.

## Run it

```bash
npm install
pip install -e ".[dev]"
python -m sealanes   # rebuilds reports/, assets/ and docs/index.html
pytest               # 8 tests, including that the page and Python give the same answers
```

[`reports/lanes.xlsx`](reports/lanes.xlsx) has all 20 lanes with live formulas: change a yellow cell and every lane updates.

The code is under the MIT License. This is a personal practice project, not connected to any chemical company.

**[See all my projects](https://harshpaswanpro.github.io/)** in one room.
