import { PRICE_LABEL } from "./pricing";

export type TicketGuide = {
  slug: string;
  title: string;
  imageAlt: string;
  description: string;
  intro: string;
  sections: { id: string; title: string; paragraphs: string[]; bullets?: string[]; link?: { href: string; label: string } }[];
};

export const guidesCheckedDate = "2026-09-30";
export const ticketGuides: TicketGuide[] = [
  {
    slug: "save-money-disney-world-tickets",
    title: "How to Save Money on Disney World Tickets",
    imageAlt: "Illustration of a family walking toward a sunlit castle, with tickets and saved coins in the foreground.",
    description: "Where we'd look for Disney World ticket savings, what we'd skip, and how to tell whether a discount is worth it for your family.",
    intro: "Disney tickets can take a big bite out of the vacation budget before you've booked a room or bought anyone a snack. You can bring that bill down by checking offers for your dates, comparing the full cost for your family, and leaving off extras you won't use. Here's where we'd start.",
    sections: [
      { id: "start-with-your-trip", title: "First, work out how many park days you want", paragraphs: [
        "Before you open another ticket website, sketch out your week. Arrival day, park days, a pool day, the flight home. It doesn't need to be a minute-by-minute itinerary. You're just figuring out how many days of admission you'll actually use.",
        "Say you're staying six nights, but your flight lands late on Monday and you're leaving early Sunday. Add a day to sleep in and swim, and four park days might be plenty. Price that trip first. You can always compare a longer ticket afterward.",
        "Keep everyone's ages and your planned park dates handy. You'll need the same details each time you check a price."
      ], bullets: ["First and last planned park day", "Number of days you actually want in the parks", "Number of guests in each ticket age category", "Ticket options you expect to use"] },
      { id: "disney-offers", title: "Have a look at Disney's offers", paragraphs: [
        "Yes, even if you're hoping to buy somewhere else. Disney's Special Offers page is a good first stop because you can see what's available directly before you start comparing.",
        "Open the offer and read what it includes. Is it a ticket discount, a hotel discount, or a package that requires both? Check the travel dates and booking deadline, too. It's frustrating to get excited about a price and then discover it ends the week before you arrive.",
        "Florida resident and military offers are worth checking if you qualify. Look at the identification requirements for the people using the tickets, rather than assuming one eligible person covers everyone.",
        "And if a package catches your eye, add up what you'd pay for your original hotel choice and separate tickets. A ticket perk can be tempting, but a more expensive room still has to come out of the same vacation budget."
      ], link: { href: "https://disneyworld.disney.go.com/special-offers/", label: "Check Disney's current special offers" } },
      { id: "flexible-dates", title: "Try another set of dates, if you have the choice", paragraphs: [
        "Disney's standard ticket price depends on the start date and the number of days. If you haven't booked the rest of the trip, check a second travel window you could actually make work.",
        "Then look at flights and rooms for those dates. A lower ticket total won't get you very far if the airfare goes up by more than you saved.",
        "Already tied to a school break? Keep your dates and skip this part. There are other things you can compare without trying to rearrange the family calendar."
      ], link: { href: "https://plandisney.disney.go.com/question/wdw-ticket-prices-628120/", label: "Disney's explanation of date-based pricing" } },
      { id: "extras", title: "Would you actually use Park Hopper?", paragraphs: [
        "Park Hopper lets you visit more than one theme park in a day, subject to capacity. A standard ticket covers one park per day. Before paying for hopping, think about which days you'd use it.",
        "Picture your afternoon after a morning in the park with two young kids: everyone's hot, someone's shoes are rubbing, and the hotel pool is sounding pretty good. If your plan is a swim, dinner, and bed, you may not need that second park.",
        "On the other hand, if you're planning a morning at one park and dinner at EPCOT, hopping has a clear purpose. Price both tickets and decide whether that plan is worth the difference to you.",
        "Extra park days deserve the same thought. A lower average cost per day can look appealing while the total bill keeps climbing. Buy the days you want to spend in the parks."
      ], link: { href: "https://disneyworld.disney.go.com/admission/tickets/", label: "Compare Disney's ticket options" } },
      { id: "compare-sellers", title: "Check other sellers and special ticket offers", paragraphs: [
        "With Disney's price in hand, compare a few established ticket sellers. Verify any claim of Disney authorization, and make sure you can find contact details and the delivery, change, and refund terms. Write down the final total, including tax.",
        "Group and convention ticket offers are also worth a look for eligible trips. These have their own purchase requirements and dates, so an overlap with your vacation is only part of the check.",
        `That's what we help with at Secret Mouse Tickets. Checking your dates is free. If we find a match and you choose to continue, there's a one-time ${PRICE_LABEL} matching fee. You then buy your tickets separately, directly from Disney. Count our fee in your comparison, too.`
      ], link: { href: "/disney-world-group-convention-tickets", label: "Understand group and convention ticket offers" } },
      { id: "final-total", title: "Look at what you'll pay for everyone", paragraphs: [
        "A per-day price is handy for an ad. For your budget, you need the total for everyone who's going, with taxes and fees included. Put those totals next to each other and double-check that the dates, days, and ticket options match.",
        "Read any restrictions on the cheaper offer before buying. Saving money feels a lot less satisfying if you discover you've lost a park visit you really wanted.",
        "Once you've checked a few solid options and found a price you're comfortable with, it's okay to close the tabs. There are more enjoyable things to plan than another evening of ticket shopping."
      ], link: { href: "/guides/best-deal-disney-world-tickets", label: "Use our step-by-step ticket price comparison" } }
    ]
  },
  {
    slug: "best-deal-disney-world-tickets",
    title: "How to Find the Best Deal on Disney World Tickets for Your Dates",
    imageAlt: "Illustration of two admission tickets being compared beside a calculator, coins, and a planning notebook.",
    description: "Three tabs open and three different prices? Here's how to compare the tickets, include the fees, and work out which deal costs less.",
    intro: "You've found a discount. Then another site has a lower daily price, and a third says it includes an extra day. Which one actually costs less? Put the total for your family next to each offer and work from there. A quick note on your phone will do.",
    sections: [
      { id: "one-shopping-list", title: "Use the same trip details every time", paragraphs: [
        "Write down your park dates, the number of days, everyone's ages, and whether you want Park Hopper. Use that list for each quote. It's easy to click a different option on one site and end up comparing two different trips.",
        "The ages can trip you up. Disney generally prices tickets for ages 3–9 as child tickets and ages 10+ as adult tickets; under-3s don't need a theme park ticket. So if your kids are 7 and 11, you'll usually be pricing three adult tickets and one child ticket for a family of four."
      ], link: { href: "https://plandisney.disney.go.com/question/age-pay-adult-prices-tickets-429741/", label: "Check Disney's ticket age categories" } },
      { id: "baseline", title: "Save Disney's total first", paragraphs: [
        "Go through Disney's ticket selection for your trip and write down the total with tax. A screenshot is useful, especially if you're coming back to the comparison later. Note when you checked it.",
        "Check Disney's special offers as well. A seller might beat the regular price while a promotion you qualify for works out cheaper still. Give yourself both numbers before deciding."
      ], link: { href: "https://disneyworld.disney.go.com/special-offers/", label: "Look for an applicable Disney offer" } },
      { id: "comparison-checklist", title: "Check what's included before you compare the totals", paragraphs: [
        "This is the boring bit, but it's worth a few minutes. Look at how many admissions you're buying, which parks you can visit, and the dates you can use them. Then check the extras and fees.",
        "If the kids have their hearts set on a particular park, make sure it's included. If you've planned a rest day between visits, make sure the ticket's valid window allows your schedule. A cheaper offer only helps if it fits the week you're planning."
      ], bullets: ["Total for everyone, including tax", "Separate booking or matching fees", "Number of admissions and included parks", "Park Hopper or other included options", "Valid dates, expiration, and any blocked dates", "Eligibility, ID, and reservation requirements", "Delivery, changes, and refund terms"] },
      { id: "do-the-math", title: "Count the fee, too", paragraphs: [
        `For a Secret Mouse match, add our ${PRICE_LABEL} fee to the Disney ticket total before comparing it with another option. That's one matching fee for the purchase, not an extra charge for every person or park day.`,
        "Suppose Disney's regular tickets come to $2,000 and a matching offer comes to $1,800. Add a $29 matching fee and you'd spend $1,829. You'd have $171 left in your vacation budget compared with the regular price.",
        "Now say another seller has the same tickets for $1,810, including every fee. That option would be $19 less. We'd want you to know that before buying. The point of doing the comparison is to find out where your money goes furthest."
      ] },
      { id: "restrictions", title: "Read the offer page before paying", paragraphs: [
        "Go back to the actual sale page for the last check. A blog post or social caption can help you find an offer, but the sale page is where you need to confirm its requirements.",
        "For group and convention tickets, check who can purchase and use them as well as when they're valid. Also check whether your ticket needs a park reservation and whether your intended parks and dates are available. Ask the seller or Disney about anything you can't pin down."
      ], link: { href: "https://disneyworld.disney.go.com/experience-updates/park-reservations/?redirect=false", label: "Check Disney's park reservation requirements" } },
      { id: "make-the-choice", title: "Save the receipt and the ticket details", paragraphs: [
        "Once you've chosen, keep your confirmation, ticket description, and terms together. You'll be glad they're easy to find if you need help later.",
        "If two prices are close, take a look at the support and change terms before choosing. A few dollars may be worth paying for terms you're more comfortable with.",
        "You can check your dates with us while you're comparing. If we find a match, take a look at the numbers and see how it stacks up against the other offers you've found."
      ], link: { href: "/guides/save-money-disney-world-tickets", label: "More ways to reduce your ticket bill" } }
    ]
  },
  {
    slug: "buy-disney-world-tickets-early",
    title: "Is It Cheaper to Buy Disney World Tickets Early?",
    imageAlt: "Illustration of a trip calendar, travel bag, tickets, and hourglass overlooking a castle at sunrise.",
    description: "Should you buy now or wait for a better offer? What we'd check before committing to Disney World tickets months ahead of a trip.",
    intro: "Buying early doesn't automatically get you a cheaper Disney World ticket. We'd start looking early, though, especially before flights and hotel dates are locked in. That gives you time to compare prices without making a rushed purchase the night before your trip.",
    sections: [
      { id: "two-dates", title: "The dates you visit matter", paragraphs: [
        "Disney's standard ticket pricing depends on the ticket start date and the number of days you're buying. Paying in September for a December visit doesn't get you September's park prices.",
        "Keep that in mind when a friend tells you what they paid. Ask when they went, how many days they bought, and whether they had Park Hopper or a special offer. A great price for their trip may have very little to do with yours."
      ], link: { href: "https://plandisney.disney.go.com/question/wdw-ticket-prices-628120/", label: "Read Disney's explanation of ticket pricing" } },
      { id: "start-early", title: "Look before you book the rest of the trip", paragraphs: [
        "If you're still choosing dates, check tickets alongside flights and hotels. You might find another week that works better for the budget, or decide you'd rather have four park days and a day at the pool.",
        "Try comparing two trips you could genuinely take. Add up admission, rooms, and transportation for each. That's more useful than finding a wonderfully cheap Tuesday when nobody in the family can travel.",
        "If school or work has already settled the dates, that's fine. Spend your time comparing offers for that trip instead."
      ] },
      { id: "wait-for-sale", title: "Is it worth waiting for a sale?", paragraphs: [
        "We wouldn't count on a sale that hasn't been announced. Have a look at Disney's current offers, including their purchase deadlines and travel dates. If one fits your trip, you can compare a real price today.",
        "If you're still waiting on time off or flights, keep a note of the total and check again when those plans are settled. Just watch any booking deadline on an offer you like.",
        "Be careful with old deals that turn up in search results. Check the year and the dates before spending time trying to book one. And don't assume a promotion will return just because it ran last year."
      ], link: { href: "https://disneyworld.disney.go.com/special-offers/", label: "See offers Disney currently lists" } },
      { id: "changing-plans", title: "What if your plans change?", paragraphs: [
        "Before you buy months ahead, think about what's still up in the air. Are your flights booked? Is everyone's time off approved? Could someone drop out? Disney lists its theme park tickets as nonrefundable, so those questions are worth settling first.",
        "Some ticket changes are possible, but moving to more expensive dates can mean paying the difference. Special offers have their own conditions. Read the terms for the exact ticket you're buying rather than assuming you can move it to any future visit.",
        "If you're unsure, ask about the change you'd actually need: 'What happens if we move this trip from October to December?' That will get you a more useful answer than asking whether a ticket is flexible."
      ], link: { href: "https://plandisney.disney.go.com/question/change-dates-518933/", label: "Disney's guidance on changing ticket dates" } },
      { id: "ready-to-book", title: "When we'd feel ready to buy", paragraphs: [
        "Once the dates are settled, compare the tickets you want, check the offer requirements, and look at the final total. Confirm any park reservations your ticket needs before paying.",
        "If it fits your plans and your budget, you don't have to keep waiting for a price you might never see. Buy the tickets, save the confirmation, and get back to the fun questions, like which park you're visiting first."
      ], bullets: ["My dates and party are confirmed.", "I've checked the current offers I qualify for.", "I've compared totals with taxes and fees included.", "I understand valid dates, reservation requirements, and change terms."], link: { href: "/guides/best-deal-disney-world-tickets", label: "Walk through the price-comparison checklist" } }
    ]
  }
];
