import { greeting, type EmailPicture, type EmailTemplate } from "@/lib/emails/layout";

/* The email for an "accepted" decision, in the organising team's wording
   ("Confirmation Mail", supplied 10 December 2026): the place, how to
   secure it by paying the registration fee, and who to ask.

   To change it: edit the subject or the blocks and bump `version`, which
   is stored with every send. A string in `body` is one paragraph, and a
   line break inside it is kept; a list is a paragraph with words in bold;
   lib/emails/layout.ts lists the other blocks. `approved: false` stops the
   live site sending this email. */

/* The bank's UPI QR code for the registration fee, to the Nagarjuna
   Training Institute's account (public/emails/registration-qr.png). It
   sets no amount: the payer enters the fee. Drawn beside the bank details,
   level with their heading, as the letter has it. At 170 pixels wide the
   code still scans from an ordinary screen; under 150 it stops. */
const REGISTRATION_QR: EmailPicture = {
  src: "/emails/registration-qr.png",
  alt: "UPI QR code to pay the registration fee to Nagarjuna Training Institute (Canara Bank)",
  width: 170,
  height: 244,
};

export const accepted: EmailTemplate = {
  version: "2026-12-10",
  approved: true,
  subject: () => "Congratulations! You’ve Been Selected for the Buddhist Creators Convention 2027",
  body: (vars) => [
    [{ bold: greeting(vars) }],
    "Thank you for applying to the Buddhist Creators Convention 2027. We are delighted to let you know that you have been selected to take part in this year’s convention.",
    "We received a good number of applications, and your work and intention stood out to our selection team. We are truly happy to welcome you to a gathering of creators who share a commitment to producing meaningful Buddhist content.",

    { heading: "CONVENTION DETAILS" },
    "Dates: 18–21 February 2027\nVenue: Nagarjuna Training Institute, Nagaloka, Nagpur, Maharashtra",

    { heading: "HOW TO SECURE YOUR PLACE" },
    "Please complete the following steps by 30 December 2026:",
    [
      "1. Reply to this email to confirm your attendance.\n2. Pay the registration fee of INR 3,000 from a bank account in your own name, using the attached QR code or a bank transfer to the account below. Please enter ",
      { bold: "“Donation”" },
      " as the payment remark.\n3. Email your payment receipt and a copy of your PAN card to hello@buddhistcreators.com.",
    ],
    [{ bold: "If we do not hear from you by this date, your seat may be offered to another applicant on our waiting list." }],

    {
      picture: REGISTRATION_QR,
      beside: [
        { heading: "PAYMENT DETAILS" },
        "Account name: Nagarjuna Training Institute\nBank: Canara Bank\nAccount number: 5099101001710\nIFSC: CNRB0005099\nBranch: Bhilgaon",
      ],
    },
    [{ bold: "Please note:" }],
    [
      "• ",
      { bold: "This account accepts payments from Indian bank accounts only" },
      ". Please pay from a bank account held in your own name.\n• Your registration fee is received as a donation contribution towards accommodation and meals. Your accommodation, meals and training materials during the convention are covered by WeBuddhist.\n• If you are not an Indian citizen, please write to us before making any payment and we will guide you.",
    ],
    "Further information, including the programme schedule, accommodation details and any preparation required, will be shared with you shortly.",

    { heading: "NEED ANY HELP?" },
    "If you have any questions, please feel free to reach out to us:\nEmail: hello@buddhistcreators.com\nYash: +91 9171397216\nKP: +91 8860535074",
    "We look forward to welcoming you, and to the creativity, insight and spirit you will bring to the convention.",
    "Warm regards,\nOrganising Team\nBuddhist Creators Convention 2027",
  ],
};
