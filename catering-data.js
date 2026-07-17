/* Via Sposito — Catering menu (shared across all three locations; source PDFs identical).
   Sets window.VIA_CATERING. Half tray serves 8–10 · Full tray serves 15–18. */
(function () {
  const t = (n, d, half, full) => ({ n, d: d || "", half: half || "", full: full || "" });
  const s = (n, d, p) => ({ n, d: d || "", p: p || "" }); // single-price item

  window.VIA_CATERING = {
    note: "Half tray serves 8–10 · Full tray serves 15–18. All salads are prepared with dressing on the side. Don't see what you're looking for? Please inquire about special requests and we'll do our best to accommodate.",
    trayGroups: [
      { cat: "Salads", items: [
        t("Insalata di Pomodoro", "Tomato, red onion, extra virgin olive oil, oregano, fresh basil", "60", "90"),
        t("Insalata Ortolana", "Mixed greens, grape tomatoes, gaeta olives, red onion, balsamic vinaigrette", "50", "80"),
        t("Arugula, Pera e Parmigiano", "Baby arugula, fresh pear, parmigiano reggiano, fresh lemon & EVOO dressing", "50", "80"),
        t("Insalata di Finocchio e Arancia", "Fresh fennel, orange, gaeta olives, pepato cheese, oregano, fresh lemon & EVOO", "60", "90"),
        t("Tri Color", "Arugula, radicchio & Belgian endive, balsamic vinaigrette", "50", "80"),
        t("Insalata di Pera Agrodolce", "Spring mix, poached pear, candied walnuts, provolone, citrus vinaigrette", "60", "90"),
        t("Insalata di Rapa Rosa", "Red beets, mixed greens, oranges, candied walnuts, balsamic, topped with goat cheese", "60", "90"),
      ]},
      { cat: "Cold Antipasto", items: [
        t("Antipasto Platter", "Marinated artichoke hearts, roasted peppers, homemade mozzarella, hot & sweet sopressata, capicola, marinated mushrooms, provolone, Mediterranean olives, mortadella, prosciutto cotto & prosciutto di Parma", "80", "140"),
        t("Assorted Cheese Platter", "Parmigiano reggiano, asiago, imported provolone, fontina, pepato prima sale & homemade mozzarella", "80", "140"),
        t("Mozzarella Caprese", "Homemade mozzarella, tomato, basil & EVOO", "80", "140"),
        t("Frutti di Mare", "Scungilli octopus, shrimp & calamari with celery, carrots, garlic, fresh lemon, EVOO & parsley", "", "MP"),
        t("Baccala Salad", "Chunks of baccala with olives, capers, hot cherry vinegar peppers, garlic, potatoes, parsley, lemon & EVOO", "", "MP"),
        t("Octopus Salad", "Octopus with fresh garlic, carrots, celery, EVOO, lemon & parsley", "", "MP"),
        t("Burrata & Prosciutto Platter", "Prosciutto di Parma on a bed of arugula with beefsteak tomatoes, EVOO & balsamic", "80", "160"),
        s("Homemade Fresh Mozzarella", "", "$12 per pound"),
      ]},
      { cat: "Hot Antipasto", items: [
        t("Panelle", "Served with caciocavallo cheese & ricotta", "75", "135"),
        t("Meatballs", "Veal, beef & pork homemade meatballs, served with pomodoro sauce", "70", "120"),
        t("Stuffed Mushrooms with Sausage & Fontina", "Stuffed with sausage, homemade mozzarella & imported cheeses", "60", "110"),
        t("Arancini", "Rice balls with four cheeses", "60", "110"),
        t("Mozzarella in Carrozza", "Fresh homemade mozzarella battered in egg & fried, served with pomodoro", "50", "80"),
        t("Speidini alla Romana", "Lemon butter, capers & anchovy sauce", "60", "110"),
        t("Rollatini di Melanzane", "Eggplant stuffed with ricotta, cheese & homemade mozzarella", "70", "120"),
        t("Sausage Scarpariello", "Cheese & parsley sausage, sautéed with potatoes, hot & sweet cherry peppers, white wine", "85", "150"),
        t("Trippa alla Siciliana", "In a pomodoro sauce with peas & potatoes", "80", "150"),
        t("Gamberoni alla Mamma Maria", "Jumbo shrimp wrapped with guanciale over sautéed broccoli rabe", "80", "150"),
        t("Zucchini Sticks", "Served with pomodoro", "50", "80"),
        t("Chicken Wings", "Served with ranch & a side of buffalo sauce", "60", "100"),
        t("Chicken Tenders", "Served with honey mustard", "50", "90"),
      ]},
      { cat: "Pasta", items: [
        t("Rigatoni Marinara", "Rigatoni, basil & San Marzano plum tomato", "50", "80"),
        t("Rigatoni Filetto di Pomodoro", "Basil, San Marzano plum tomato & prosciutto", "60", "100"),
        t("Rigatoni Pomodoro", "Rigatoni in our pomodoro sauce", "50", "80"),
        t("Ravioli Pomodoro", "Ravioli in our pomodoro sauce", "60", "100"),
        t("Penne Vodka", "", "60", "100"),
        t("Rigatoni Bolognese", "Rigatoni with our one-of-a-kind veal meat sauce", "80", "150"),
        t("Linguini with Clam Sauce", "Your choice of white or red sauce", "80", "150"),
        t("Rigatoni Sunday Sauce", "Served with braciole, meatballs, pork spare rib & sausage (add pork skin +$15/$30)", "100", "180"),
        t("Gnocchi Sorrentina", "Gnocchi in pomodoro sauce with pecorino romano & homemade mozzarella", "60", "110"),
        t("Shrimp Boscaiola", "Jumbo shrimp with linguini, prosciutto di Parma, mushroom & peas in a light pink cream sauce", "80", "150"),
        t("Tortellini Prosciutto e Piselli", "Tortellini in a light cream sauce with peas & prosciutto di Parma", "80", "120"),
        t("Rigatoni alla Amatriciana", "Guanciale, San Marzano plum tomato, EVOO", "60", "100"),
        t("Penne, Broccoli Rabe & Sausage", "Sautéed broccoli rabe & sausage, garlic & red pepper flakes", "70", "120"),
        t("Penne Contadina", "Penne with pomodoro, homemade mozzarella, baby arugula & imported pecorino romano", "60", "100"),
        t("Meat Lasagna", "Fresh lasagna sheets, layers of meat sauce & béchamel", "80", "160"),
        t("Pasta al Forno Melanzane", "Penne with eggplant, pecorino romano, homemade mozzarella & pomodoro", "80", "160"),
        t("", "Gluten-free pasta available (+$15 / +$25)", "", ""),
      ]},
      { cat: "Chicken", items: [
        t("Parmigiana", "Breaded chicken cutlets, pomodoro sauce, pecorino romano & homemade mozzarella", "60", "110"),
        t("Piccata", "Sautéed chicken breast with capers in a white wine sauce", "60", "110"),
        t("Marsala", "Sautéed chicken breast in a light mushroom marsala sauce", "60", "110"),
        t("Saltimbocca", "Chicken, prosciutto, homemade mozzarella & sage in a white wine sauce", "60", "110"),
        t("Scarpariello", "Tender chicken on the bone (or boneless) with potato, hot & sweet peppers (add sausage +$15/$25)", "60", "110"),
        t("Cacciatore", "Tender chicken on the bone (or boneless) with speck, fresh basil, white wine, in a red or white sauce", "60", "110"),
        t("Francese", "Chicken sautéed in a light lemon, butter & white wine sauce", "60", "110"),
        t("Chicken Rollatini alla Anna", "Chicken breast stuffed with herbs & fontina, rolled and wrapped in prosciutto di Parma", "60", "110"),
      ]},
      { cat: "Veal", items: [
        t("Parmigiana", "Breaded veal cutlet, pomodoro sauce, pecorino romano & homemade mozzarella", "90", "170"),
        t("Piccata", "Sautéed veal scallopini with capers in a white wine sauce", "90", "170"),
        t("Marsala", "Sautéed veal scallopini in a light mushroom marsala wine sauce", "90", "170"),
        t("Saltimbocca", "Veal scallopini, prosciutto, homemade mozzarella & sage in a white wine sauce", "90", "170"),
        t("Francese", "Veal scallopini sautéed in a light lemon butter & white wine sauce", "90", "170"),
        t("Pizzaiola", "Veal cutlets in a garlic, EVOO, pomodoro sauce with white wine & oregano", "90", "170"),
      ]},
      { cat: "Beef", items: [
        t("Trippa alla Siciliana", "Served with peas & potatoes", "80", "150"),
        t("Steak Pizzaiola", "Steak in a garlic, EVOO, pomodoro sauce with white wine & oregano", "80", "150"),
        t("Filet Mignon Tips", "Filet mignon beef tips in a brown sauce with mushrooms & sliced carrots", "100", "180"),
        t("Beef Barolo", "Beef medallions with onions, pancetta, peas & button mushrooms in a wine reduction", "100", "180"),
      ]},
      { cat: "Pork", items: [
        t("Sausage Scarpariello", "Sweet sausage, onions, potatoes with hot & sweet cherry peppers", "85", "150"),
        t("Sausage & Broccoli Rabe", "Sweet sausage with sautéed broccoli rabe", "65", "120"),
        t("Hot & Sweet Sausage with Potatoes & Cherry Peppers", "", "65", "120"),
        t("Pork Tenderloin", "Your choice of hot & sweet cherry peppers, blackened, or mushroom & brandy cream sauce", "70", "130"),
        t("Berkshire Pork Chops", "Your choice of hot & sweet cherry peppers, blackened, or mushroom & brandy cream sauce", "80", "150"),
      ]},
      { cat: "Seafood", items: [
        t("Clams Oreganata", "Little neck clams, oreganata style with our seasoned breadcrumbs", "100", "180"),
        t("Shrimp Oreganata", "Jumbo wild-caught shrimp, oreganata style with our seasoned breadcrumbs", "100", "180"),
        t("Zuppa di Vongole", "Red, white or Fra Diavolo", "80", "140"),
        t("Zuppa di Cozze", "White, red or Fra Diavolo", "70", "140"),
        t("Scoglio di Vongole e Cozze", "White, red or Fra Diavolo", "80", "150"),
        t("Seafood Fra Diavolo", "Shrimp, mussels, clams & calamari in our homemade Fra Diavolo sauce, served with linguini (add lobster +MP)", "80", "140"),
        t("Lobster Fra Diavolo", "Whole lobster or lobster tails in our homemade Fra Diavolo sauce, served with linguini", "", "MP"),
        t("Shrimp Scampi", "Jumbo shrimp tossed in a light butter & lemon sauce", "100", "180"),
        t("Shrimp Francese", "Shrimp sautéed in a light lemon, butter & white wine sauce", "100", "180"),
        t("Salmon", "Your choice of grilled, honey glazed, cream of fennel, beurre blanc or gratinati", "80", "150"),
        t("Shrimp Parmigiana", "Breaded jumbo shrimp, pomodoro sauce, pecorino romano & homemade mozzarella", "100", "180"),
        t("Calamari Gratinati", "Seasoned breadcrumbs, baked", "85", "160"),
      ]},
      { cat: "Risotto", items: [
        t("Risotto Milanese", "Arborio rice, saffron, parmigiano reggiano", "50", "90"),
        t("Risotto alla Boscaiola", "Arborio rice, wild mushrooms, prosciutto di Parma", "65", "120"),
        t("Risotto with Sausage & Radicchio", "", "80", "150"),
        t("Risotto alla Pescatora", "Clams, mussels, shrimp & calamari with white or red sauce (add lobster +MP)", "90", "170"),
      ]},
      { cat: "Vegetables & Sides", items: [
        t("Rollatini di Melenzane alla Napoletana", "", "70", "120"),
        t("Eggplant Parmigiana", "Egg-battered eggplant, pomodoro sauce, pecorino romano & homemade mozzarella", "60", "110"),
        t("Sautéed Broccoli Rabe", "In garlic & EVOO", "55", "100"),
        t("Long Hots", "Sautéed long hots with garlic & EVOO", "50", "90"),
        t("Roasted Potatoes", "", "50", "90"),
        t("Mashed Potatoes", "", "55", "100"),
        t("Sweet Potatoes", "Baked or mashed", "55", "100"),
        t("Seasonal Vegetable Medley", "", "50", "90"),
        t("Sautéed Baby Spinach", "In garlic & EVOO", "50", "90"),
        t("Zucchini Sticks", "", "50", "90"),
        t("Potato Croquettes", "", "60", "110"),
        t("French Fries", "", "40", "70"),
      ]},
    ],
    focaccia: {
      cat: "Focaccia",
      note: "Custom focaccia available upon request.",
      items: [
        s("Tomato & Oregano", "", "18"),
        s("Peppers & Onions", "", "18"),
        s("Onion & Olives", "", "18"),
        s("Grape Tomato, Sea Salt & EVOO", "", "18"),
        s("Rosemary, Sea Salt & EVOO", "", "18"),
        s("Sfincione", "Sicilian style with breadcrumbs, anchovies, onion & pecorino romano", "22"),
      ],
    },
    heroes: {
      cat: "Hero Sandwiches",
      note: "Each sandwich is 3 feet long. Price per foot.",
      items: [
        s("Sweet Sausage, Sautéed Peppers & Onions", "", "24"),
        s("Chicken, Fresh Mozzarella & Roasted Peppers", "Grilled or crispy chicken, homemade mozzarella & roasted peppers", "24"),
        s("Caprese", "Homemade mozzarella, beefsteak tomatoes, roasted peppers, basil, EVOO", "22"),
        s("Vincenzo Special", "Grilled or crispy chicken, homemade mozzarella, prosciutto di Parma, roasted peppers, balsamic glaze", "25"),
        s("Italiano", "Mortadella, capicola, sopressata, prosciutto cotto, romaine, tomato, red onion, red vinegar, oregano, provolone, EVOO", "25"),
        s("Vegetarian", "Chef's choice seasonal vegetables", "23"),
        s("Chicken with Broccoli Rabe", "Grilled or crispy chicken, sautéed broccoli rabe, homemade mozzarella & EVOO", "25"),
        s("Chicken Arugula", "Grilled or crispy chicken, portobello mushroom, arugula, provolone, balsamic", "24"),
        s("Roma", "Prosciutto di Parma, homemade mozzarella, roasted peppers, EVOO", "25"),
        s("Rosetta", "Fresh mozzarella, mortadella, tomato, arugula, toasted pistachio, EVOO", "24"),
        s("Bisteccone", "Sliced ribeye steak, sautéed hot cherry peppers & onions, french fries, provolone", "30"),
        s("Panelle Special", "Chickpea patty, caciocavallo & ricotta — Sm $80 / Lrg $135", "80 / 135"),
        s("Profumato", "Prosciutto cotto, homemade mozzarella, tomato, provolone, basil, oregano, EVOO", "24"),
        s("Parmigiana — Chicken", "", "24"),
        s("Parmigiana — Veal", "", "26"),
        s("Parmigiana — Eggplant", "", "22"),
        s("Parmigiana — Meatball", "", "24"),
      ],
    },
    desserts: {
      cat: "Desserts & Whole Cakes",
      items: [
        s("Homemade Tiramisu", "", "80"),
        s("Homemade Cannoli", "", "$65 / 25pc · $120 / 50pc"),
        s("Homemade Italian Cheesecake", "12\"", "100"),
        s("Homemade American Cheesecake", "10\"", "80"),
      ],
    },
  };

  const sec = (label, choose, items) => ({ label, choose: choose || "", items });
  const cnSides = ["Dusty Potatoes", "Mashed Potatoes", "French Fries", "Spinach", "Brussel Sprouts", "String Beans"];
  const salad2 = ["Ortolana", "Caesar"];

  window.VIA_PARTY = {
    "colts-neck": {
      style: "per-person",
      intro: "Celebration packages served family style at our Colts Neck flagship, with an optional full bar. Entrées can be plated upon request.",
      packages: [
        { name: "Package 1", price: "$65", unit: "per person", sections: [
          sec("Appetizers", "Choose Three", ["Mozzarella alla Caprese", "Fried Calamari", "Sausage Contadina", "Meatballs", "Baked Clams", "Rice Balls", "Eggplant Rollatini", "Margherita Pizza"]),
          sec("Salad", "Choose One", salad2),
          sec("Entrée", "Choose Three", ["Penne Bolognese", "Penne Pomodoro", "Rigatoni Zozzona", "Paccheri Vodka", "Chicken Parmigiana", "Chicken Marsala", "Chicken Francese", "Salmon Oreganata"]),
          sec("Sides", "Choose Two", cnSides),
        ], addOns: ["Filet Mignon +$15", "Prime Boneless Ribeye +$15", "Pork Chop +$7"] },
        { name: "Package 2", price: "$85", unit: "per person", sections: [
          sec("Appetizers", "Choose Four", ["Mozzarella alla Caprese", "Meatballs", "Charcuterie Board", "Eggplant Rollatini", "Fried Calamari", "Rice Balls", "Baked Clams", "Sausage Contadina", "Shrimp Oreganata", "Margherita Pizza"]),
          sec("Salad", "Choose One", salad2),
          sec("Entrée", "Choose Three", ["Penne Bolognese", "Penne Pomodoro", "Rigatoni Zozzona", "Paccheri Vodka", "Chicken Parmigiana", "Chicken Marsala", "Chicken Francese", "Grilled Pork Chop", "Pork Chop with Sweet & Spicy Cherry Peppers", "Marsala Pork Chop", "Salmon Oreganata", "Shrimp Arrabbiata"]),
          sec("Sides", "Choose Two", cnSides),
        ], addOns: ["Filet Mignon +$15", "Prime Boneless Ribeye +$15"] },
        { name: "Package 3", price: "$115", unit: "per person", sections: [
          sec("Pizza", "", ["Margherita"]),
          sec("Appetizers", "Choose Four", ["Mozzarella alla Caprese", "Meatballs", "Charcuterie Board", "Fried Calamari", "Baked Clams", "Shrimp Oreganata", "Rice Balls", "Sausage Contadina", "Angry Shrimp"]),
          sec("Salad", "Choose One", ["Panzanella", "Ortolana", "Caesar"]),
          sec("Entrée", "Choose Three", ["Penne Bolognese", "Penne Pomodoro", "Rigatoni Zozzona", "Paccheri Vodka", "Chicken Parmigiana", "Chicken Marsala", "Chicken Francese", "Ricciola Piccata", "Salmon Oreganata", "Prime Boneless Ribeye", "Grilled Pork Chop", "Pork Chop with Sweet & Spicy Cherry Peppers", "Marsala Pork Chop"]),
          sec("Sides", "Choose Two", cnSides),
        ], addOns: ["Filet Mignon +$15", "Lamb Chops +$15"] },
      ],
      extras: [
        { cat: "Bar Enhancements", items: [
          s("Open Bar", "", "$50 / person"), s("Top Shelf", "", "$75 / person"),
          s("Mimosa", "", "$12 / person"), s("Champagne Toast", "", "$6 / person"),
          s("Sangria, Red or White", "", "$12 / person"), s("Beer, Red or White Wine", "", "$25 / person"),
          s("Espresso", "Single / Double", "$4 / $6"), s("Cappuccino", "", "$7"),
        ]},
        { cat: "Dessert Platters", items: [
          s("Dessert Platter", "Seasonal", "$45 / platter"),
          s("Fruit Platter", "", "$35 / platter"),
          s("Zeppoles Platter with Nutella", "", "$35 / platter"),
        ]},
      ],
      footer: "Entrées can be plated upon request.",
    },
  };

  const byob = {
    style: "byob",
    intro: "Family-style celebration packages for our BYOB kitchen — bring your favorite bottle. All party packages served family style. All menus (including head count) must be finalized 7 days prior to your event; no changes after finalizing. 25% deposit required.",
    packages: [
      { name: "Pizza Package", price: "$45", unit: "per person, plus tax & service fee", meta: "Available Monday – Thursday", sections: [
        sec("First Course", "Choice of Three", ["Homemade Mozzarella Caprese", "Arancini", "Mozzarella in Carrozza", "Zuppa di Cozze (Red or White)", "Rollatini di Melenzana", "Chicken Wings", "Potato Croquette"]),
        sec("Second Course", "Unlimited choice of three · no takeaway", ["Pizza della Nonna", "Margherita", "Bianca", "Gardinia (Vodka Pizza)", "Traditional"]),
        sec("Third Course", "", ["Zeppoles", "Coffee & Tea"]),
      ], addOns: ["Salad Course (Caesar or Ortolana) +$5 per person"] },
      { name: "Dinner Package One", price: "$50", unit: "per person, plus tax & service fee", sections: [
        sec("First Course", "Choice of Two", ["Margherita Pizza", "Homemade Mozzarella Caprese", "Arancini", "Polpette", "Rollatini di Melenzana", "Zuppa di Cozze (Red or White)"]),
        sec("Second Course", "Choose One", ["Penne alla Vodka", "Rigatoni Marinara"]),
        sec("Entrée", "Choice of Two · served with chef's choice of side", ["Chicken Marsala", "Chicken Parmigiana", "Chicken Francese", "Salmon (Grilled or Oreganata)", "Eggplant Parmigiana"]),
        sec("Dessert", "", ["Zeppoles", "Coffee & Tea"]),
      ], addOns: ["Add Pork Chop +$7 per person", "Add Steak +$15 per person", "Salad Course (Caesar or Ortolana) +$5 per person", "Fruit Platter +$5 per person", "Assorted Italian Cookies +$5 per person"] },
      { name: "Dinner Package Two", price: "$65", unit: "per person, plus tax & service fee", sections: [
        sec("First Course", "Choice of Three", ["Margherita Pizza", "Antipasto Rustico", "Homemade Mozzarella Caprese", "Calamari Fritti", "Calamari Gratinati", "Sausage Scarpariello", "Polpette", "Zuppa di Cozze or Vongole (Red or White)", "Clams Oreganata", "Arancini", "Rollatini di Melenzana"]),
        sec("Second Course", "Choice of Two", ["Penne alla Vodka", "Penne Prosciutto e Piselli", "Penne, Sausage & Broccoli Rabe", "Rigatoni Marinara", "Rigatoni Bolognese", "Rigatoni alla Amatriciana"]),
        sec("Entrée", "Choice of Two · served with chef's choice of side", ["Chicken Marsala", "Chicken Parmigiana", "Chicken Scarpariello", "Chicken Piccata", "Chicken Francese", "Veal Marsala", "Veal Parmigiana", "Shrimp Oreganata", "Salmon (Grilled or Oreganata)", "Pork Chop", "Eggplant Parmigiana", "Australian Bass"]),
        sec("Dessert", "", ["Zeppoles", "Coffee & Tea"]),
      ], addOns: ["Add Steak +$15 per person", "Salad Course (Caesar or Ortolana) +$5 per person", "Fruit Platter +$5 per person", "Assorted Italian Cookies +$5 per person"] },
    ],
    footer: "Ask us about our Reception & Repass menu options.",
  };
  window.VIA_PARTY["old-bridge"] = byob;
  window.VIA_PARTY["red-bank"] = byob;
})();
