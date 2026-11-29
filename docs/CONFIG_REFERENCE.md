# FlowEngine config reference

Each business is one JSON file. Start with an example, choose a new `flowId`, and use the admin preview before publishing. Use double quotes and save the file with a `.json` extension.

## Keys

The [schema table in CONFIG_PLAN.md](CONFIG_PLAN.md#1-schema) lists every key, its type, defaults, and behavior. For a schedule, use the business's time zone and keep class and cinema event dates inside the booking horizon. IDs are stable references. Change a display name without changing its ID.

Availability and booking URLs are fixed. `queryMap` only renames incoming query parameters. `constraints.allowOverlap` and `policies.waitlist` are stored for information. Prices are quoted as plain amounts and there is no payment.

## Sample configurations

The following are complete examples. Fixed dates are illustrative and should be updated for a later demo.

### Glow Salon

```json
{
  "schemaVersion": 2,
  "flowId": "salon-booking",
  "vertical": "salon",
  "title": "Glow Salon",
  "description": "Book a haircut or spa treatment.",
  "branding": {
    "name": "Glow Salon",
    "theme": {
      "primary": "#a13764",
      "background": "#ffffff",
      "text": "#111827"
    }
  },
  "timeScale": "time",
  "capacityModel": "slot_based",
  "layout": {
    "flow": [
      "service",
      "provider",
      "date",
      "slot"
    ]
  },
  "booking": {
    "endpoint": "/api/bookings"
  },
  "availability": {
    "endpoint": "/api/availability"
  },
  "constraints": {
    "maxHorizonDays": 21
  },
  "slotIntervalMinutes": 30,
  "catalog": [
    {
      "id": "haircut",
      "type": "service",
      "name": "Haircut",
      "durationMinutes": 30,
      "price": 15
    },
    {
      "id": "spa",
      "type": "service",
      "name": "Spa treatment",
      "durationMinutes": 60,
      "price": 35
    }
  ],
  "resources": [
    {
      "id": "asha",
      "kind": "provider",
      "name": "Asha",
      "catalogIds": [
        "haircut",
        "spa"
      ]
    },
    {
      "id": "neha",
      "kind": "provider",
      "name": "Neha",
      "catalogIds": [
        "haircut",
        "spa"
      ]
    }
  ],
  "schedule": {
    "timeZone": "Asia/Kolkata",
    "windows": [
      {
        "resourceId": "asha",
        "weekday": 0,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "asha",
        "weekday": 1,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "asha",
        "weekday": 2,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "asha",
        "weekday": 3,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "asha",
        "weekday": 4,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "asha",
        "weekday": 5,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "asha",
        "weekday": 6,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "neha",
        "weekday": 0,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "neha",
        "weekday": 1,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "neha",
        "weekday": 2,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "neha",
        "weekday": 3,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "neha",
        "weekday": 4,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "neha",
        "weekday": 5,
        "start": "10:00",
        "end": "18:00"
      },
      {
        "resourceId": "neha",
        "weekday": 6,
        "start": "10:00",
        "end": "18:00"
      }
    ]
  }
}
```

### Motion Studio

```json
{
  "schemaVersion": 2,
  "flowId": "class-booking",
  "vertical": "class",
  "title": "Motion Studio",
  "description": "Choose a class and check remaining seats.",
  "branding": {
    "name": "Motion Studio",
    "theme": {
      "primary": "#28637d",
      "background": "#ffffff",
      "text": "#111827"
    }
  },
  "timeScale": "time",
  "capacityModel": "seat_based",
  "layout": {
    "flow": [
      "class",
      "session",
      "quantity"
    ]
  },
  "booking": {
    "endpoint": "/api/bookings"
  },
  "availability": {
    "endpoint": "/api/availability"
  },
  "constraints": {
    "maxHorizonDays": 21
  },
  "catalog": [
    {
      "id": "yoga101",
      "type": "class",
      "name": "Yoga 101",
      "durationMinutes": 60,
      "price": 15,
      "seatsTotal": 20
    },
    {
      "id": "pilates",
      "type": "class",
      "name": "Pilates Basics",
      "durationMinutes": 60,
      "price": 18,
      "seatsTotal": 15
    }
  ],
  "resources": [
    {
      "id": "rm_a",
      "kind": "room",
      "name": "Studio A"
    }
  ],
  "schedule": {
    "timeZone": "Asia/Kolkata",
    "events": [
      {
        "id": "yoga101-1",
        "catalogId": "yoga101",
        "resourceId": "rm_a",
        "start": "2026-12-01T11:00:00+05:30"
      },
      {
        "id": "pilates-1",
        "catalogId": "pilates",
        "resourceId": "rm_a",
        "start": "2026-12-01T14:00:00+05:30"
      },
      {
        "id": "yoga101-2",
        "catalogId": "yoga101",
        "resourceId": "rm_a",
        "start": "2026-12-02T11:00:00+05:30"
      },
      {
        "id": "pilates-2",
        "catalogId": "pilates",
        "resourceId": "rm_a",
        "start": "2026-12-02T14:00:00+05:30"
      },
      {
        "id": "yoga101-3",
        "catalogId": "yoga101",
        "resourceId": "rm_a",
        "start": "2026-12-03T11:00:00+05:30"
      },
      {
        "id": "pilates-3",
        "catalogId": "pilates",
        "resourceId": "rm_a",
        "start": "2026-12-03T14:00:00+05:30"
      }
    ]
  },
  "policies": {
    "waitlist": true
  },
  "copy": {
    "cta": "Join class",
    "sessionLabel": "Select a session",
    "seatsLeftLabel": "seats left"
  }
}
```

### Hotel Booking

```json
{
  "schemaVersion": 2,
  "flowId": "hotel-booking",
  "vertical": "hotel",
  "title": "Hotel Booking",
  "description": "Choose a hotel and check room availability.",
  "branding": {
    "name": "Hotel Booking",
    "theme": {
      "primary": "#28775f",
      "background": "#ffffff",
      "text": "#111827"
    }
  },
  "timeScale": "date",
  "capacityModel": "unit_based",
  "layout": {
    "flow": [
      "city",
      "hotel",
      "dates",
      "room"
    ]
  },
  "booking": {
    "endpoint": "/api/bookings"
  },
  "availability": {
    "endpoint": "/api/availability"
  },
  "constraints": {
    "maxHorizonDays": 21
  },
  "catalog": [
    {
      "id": "standard",
      "type": "room",
      "name": "Standard",
      "price": 60,
      "unitsTotal": 10
    },
    {
      "id": "deluxe",
      "type": "room",
      "name": "Deluxe",
      "price": 95,
      "unitsTotal": 5
    },
    {
      "id": "suite",
      "type": "room",
      "name": "Suite",
      "price": 130,
      "unitsTotal": 2
    }
  ],
  "resources": [
    {
      "id": "city-inn",
      "kind": "hotel",
      "name": "City Inn",
      "city": "Mumbai",
      "catalogIds": [
        "standard",
        "deluxe"
      ]
    },
    {
      "id": "garden-suites",
      "kind": "hotel",
      "name": "Garden Suites",
      "city": "Pune",
      "catalogIds": [
        "standard",
        "suite"
      ]
    }
  ],
  "schedule": {
    "timeZone": "Asia/Kolkata"
  }
}
```

### Cinema Booking

```json
{
  "schemaVersion": 2,
  "flowId": "movie-booking",
  "vertical": "cinema",
  "title": "Cinema Booking",
  "description": "Choose a film and reserve a seat.",
  "branding": {
    "name": "Cinema Booking",
    "theme": {
      "primary": "#6942a0",
      "background": "#ffffff",
      "text": "#111827"
    }
  },
  "timeScale": "time",
  "capacityModel": "seat_based",
  "layout": {
    "flow": [
      "theater",
      "movie",
      "showtime",
      "seat"
    ]
  },
  "booking": {
    "endpoint": "/api/bookings"
  },
  "availability": {
    "endpoint": "/api/availability"
  },
  "constraints": {
    "maxHorizonDays": 21
  },
  "catalog": [
    {
      "id": "moon-station",
      "type": "movie",
      "name": "Moon Station",
      "durationMinutes": 120,
      "price": 12
    },
    {
      "id": "last-train",
      "type": "movie",
      "name": "The Last Train",
      "durationMinutes": 100,
      "price": 10
    }
  ],
  "resources": [
    {
      "id": "city-cinema",
      "kind": "theater",
      "name": "City Cinema",
      "seatMap": {
        "rows": [
          "A",
          "B",
          "C",
          "D",
          "E"
        ],
        "seatsPerRow": 8
      }
    },
    {
      "id": "central",
      "kind": "theater",
      "name": "Central Multiplex",
      "seatMap": {
        "rows": [
          "A",
          "B",
          "C"
        ],
        "seatsPerRow": 6
      }
    }
  ],
  "schedule": {
    "timeZone": "Asia/Kolkata",
    "events": [
      {
        "id": "moon-station-1",
        "catalogId": "moon-station",
        "resourceId": "city-cinema",
        "start": "2026-12-01T11:30:00+05:30"
      },
      {
        "id": "last-train-1",
        "catalogId": "last-train",
        "resourceId": "central",
        "start": "2026-12-01T19:00:00+05:30"
      },
      {
        "id": "moon-station-2",
        "catalogId": "moon-station",
        "resourceId": "city-cinema",
        "start": "2026-12-02T11:30:00+05:30"
      },
      {
        "id": "last-train-2",
        "catalogId": "last-train",
        "resourceId": "central",
        "start": "2026-12-02T19:00:00+05:30"
      },
      {
        "id": "moon-station-3",
        "catalogId": "moon-station",
        "resourceId": "city-cinema",
        "start": "2026-12-03T11:30:00+05:30"
      },
      {
        "id": "last-train-3",
        "catalogId": "last-train",
        "resourceId": "central",
        "start": "2026-12-03T19:00:00+05:30"
      }
    ]
  }
}
```

### Flight Booking

```json
{
  "schemaVersion": 2,
  "flowId": "flight-booking",
  "vertical": "flight",
  "title": "Flight Booking",
  "description": "Save a one-way or round-trip flight request.",
  "branding": {
    "name": "Flight Booking",
    "theme": {
      "primary": "#3157d5",
      "background": "#ffffff",
      "text": "#111827"
    }
  },
  "timeScale": "none",
  "capacityModel": "none",
  "layout": {
    "flow": [
      "form"
    ],
    "form": [
      {
        "id": "tripType",
        "type": "radio",
        "label": "Trip type",
        "required": true,
        "options": [
          {
            "id": "one-way",
            "name": "One way"
          },
          {
            "id": "round-trip",
            "name": "Round trip"
          }
        ]
      },
      {
        "id": "origin",
        "type": "text",
        "label": "Origin",
        "required": true,
        "minLength": 2
      },
      {
        "id": "destination",
        "type": "text",
        "label": "Destination",
        "required": true,
        "minLength": 2
      },
      {
        "id": "departureDate",
        "type": "date",
        "label": "Departure date",
        "required": true
      },
      {
        "id": "returnDate",
        "type": "date",
        "label": "Return date",
        "required": true,
        "afterField": "departureDate",
        "showWhen": {
          "field": "tripType",
          "equals": "round-trip"
        }
      },
      {
        "id": "adults",
        "type": "number",
        "label": "Adults",
        "required": true,
        "min": 1,
        "max": 9
      },
      {
        "id": "children",
        "type": "number",
        "label": "Children",
        "required": true,
        "min": 0,
        "max": 8
      }
    ]
  },
  "booking": {
    "endpoint": "/api/bookings"
  }
}
```

