import {type Message} from "../providers.js"
import { client, model } from "../modelSelector.js"

export  const shrink = async(messages:Message[]) => {
    let first = (messages[0]?.role === "system") ? 1 : 0;
    let start = messages.length - 10;
    if(start < first) return;
    while(start > first && messages[start]?.role !== "user") start--;
    let old = JSON.stringify(messages.slice(first, start));


     const res = await client.chat.completions.create({ model, 
        messages:[{
            role:"system", content:` The user will provide you with a JSON array of messages, and you will return a JSON array of messages that is shorter than the original. You should keep all messages from the last 10 messages, and summarize the rest into a single message. The summary should be concise and capture the main points of the conversation. The summary should be in the same format as the original messages, with each message having a role and content. The summary should not include any new information or opinions, and should only reflect what was said in the original messages. Here is the conversation history to summarize: ${old}`
         }]
    });

    let summary = `Summary of our earlier chat:\n${res.choices[0]!.message.content}`;
    messages.splice(first, start - first, {role:"system", content:summary});

}

