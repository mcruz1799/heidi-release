# Workflow actions catalog

Every action in the builder's action picker, grouped as the picker groups them. Read this before
designing around a supposed missing feature: "I could not find it" is not "it does not exist".

Actions marked **(premium)** bill per execution; see [workflows-pro-pricing.md](workflows-pro-pricing.md).
The builder's "Premium" badge is the live source of truth.

## Internal (control flow)
Wait · Goal event · Split · Update custom value · **Go to** · Date/time formatter (premium) ·
Number formatter (premium) · Math operation (premium) · Set event start date · Add to workflow ·
Remove from workflow · Array formatter (premium) · Drip · Text formatter (premium) ·
Custom code (premium) · Workflow AI (premium)

- **Go to** jumps to another node: this is how If/Else branches converge.
- **Add to / Remove from workflow** hand a contact to another workflow.

## Contact
Add contact tag · Remove contact tag · If / else · Create contact · Find contact ·
**Assign to user** · Remove assigned user · Enable/disable DND · Add to notes · Copy contact ·
Edit conversation · Add task · Delete contact · Modify contact engagement score ·
Add contact followers · Remove contact followers · Merge contact · Email verification ·
Update contact field

- **Assign to user** with more than one user shows "Split traffic: Equally": native round robin.

## Opportunity
Create/update opportunity · Remove opportunity · **Add owner to opportunity** ·
Remove owner from opportunity · Add follower(s) to opportunity · Remove follower(s) from
opportunity · Find opportunity · Update opportunity

- Create/update opportunity has no owner field; ownership is a separate action.

## Communication
Send email · Send SMS · Slack (premium) · Call · Voicemail · Messenger · Instagram DM ·
Manual action to SMS · Manual action to call · GMB messaging · Send internal notification ·
Send review request · Conversation AI · Facebook interactive messenger · Instagram interactive
messenger · Reply in comments · WhatsApp: send flows · Send live chat message ·
Update conversation AI bot and status · Book appointment · Log external call · WhatsApp ·
WhatsApp media · WhatsApp interactive messages · TikTok interactive messenger ·
RCS interactive message · Send RCS · Add internal comments

## Payments
Stripe one time charge · Send invoice · Send estimate · Send documents & contracts ·
Send recurring invoice · Update inventory

## Appointments
Update appointment status · Create appointment / booking note · Generate one time booking link

## Send data
Webhook · Custom webhook (premium) · Google Sheets (premium)

## Custom objects, associations, company
Create associated record for contact · Update associated record for contact ·
Add associated records to workflow · Associate records · Create and associate company ·
Update associated company · Clear associated company fields

## AI
AI Agent · External AI models · GPT powered by OpenAI · AI image generation ·
Eliza AI appointment booking · Send to Eliza agent platform · Invoke agent in agent studio ·
AI translate · AI summarize · AI intent detection · AI decision maker · AI extract data ·
AI analyze image · AI capture information · AI splitter · AI message · Custom message ·
Transfer bot · Continue conversation

## Marketing
Add to Google Analytics · Add to Google Ads · Facebook: add to custom audience ·
Meta conversion API · Generate marketing audit report

These four integrations are widely reported not to survive a snapshot push. Verify after install.

## Voice AI and call flow
Voice AI outbound call · Gather input on call · Say or play message · Connect to call · End call ·
Record voicemail

- **Connect to call** rings the user's "Default channel for IVR", which defaults to the web app,
  not their phone. Set it to the phone number on each user an IVR connects to.
- Voice AI outbound actions are blocked on sub-accounts without outbound calling enabled.

## Affiliate, membership, certificates, communities
Add to affiliate manager · Update affiliate · Add to affiliate campaign · Remove from affiliate
campaign · Add leads under an affiliate · Add manual sales for an affiliate · Course grant offer ·
Course revoke offer · Grant course access · Revoke course access · Issue certificate · Issue badge ·
Smart push notification · Grant group access · Revoke group access · Grant private channel access ·
Revoke private channel access

The picker changes as GoHighLevel ships; Heidi can re-read the live list from your builder tab.
