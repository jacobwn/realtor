DATABASE_URL="xxx" npx drizzle-kit push

DATABASE_URL="xxx" npx tsx seed-numbers.ts

# Misc
    - There are three types of users.
        - The non logged in buyer (he watches generic houses etc)
        - The logged in finder
            - Saved in better auth table with role as "user"
        - The realtor
            - He is signned in as "admin"

# Buyers
app/api:
    /admin/buyers/[buyerId]/message: 
        - Seems to be where the polling on the frontend lands
    /dev/whatsapp/route.ts: 
        - Where you send curl mock I-am-realtor messages, it then uses functions
        in lib/mock-whatsapp
    /webhooks/whatsapp/route.ts
        - saves incomming messages to db (the only thing to touch the db formessages)
lib:
    /suggest-reply.ts
        - the llm that pretends to be the realtor
    /mock-whatsapp.ts
        - sends realtor messages to webhook
        - makes llm reply and sends to webhook
    /messages.ts: 
        - The function that sends all messages to webhook
        - New messages for the polling
    / phone-number.ts
        - Useful "save number to db only if it hasnt been seen before"
app/admin/buyers/[buyerId]
    - Shows a single buyer
    /actions.ts
        - Only has linking/unlinking numbers
    /message-list.tsx
        - Does the polling to update the whatsapp messages
    /page.tsx
        - Seems to only handle the linking/unlinking of buyer-number links

Change:
    - You now make new messages by sending curl to api/dev/whatsapp that saves directly to db,
    change it so that you trigger a function that sends it to the webhook and starts the llm
    answer-making that also gets sent to the webhook
        - Then all messages will come in to the webhook

## How it fits together [LLM]

All WhatsApp messages, both `in` and `out`, reach the database through one door:
`POST /api/webhooks/whatsapp`, which calls `recordMessage`. Nothing else writes messages.

For testing, I curl `/api/dev/whatsapp` to pretend the realtor sent a message. That
message goes to the webhook, then Gemini writes a fake buyer reply, which goes to the
webhook too.

The buyer page only reads messages, by checking for new ones every few seconds.

Later, the real WhatsApp provider replaces the dev route and calls the webhook itself.