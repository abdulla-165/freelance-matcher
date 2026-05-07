import { NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const { image } = await req.json();

    if (!image) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert immigration document analyst. Your task is to identify and extract entry and exit stamps from Indian immigration. For each stamp, identify the date, the port of entry/exit (e.g., Mumbai, Delhi, Bengaluru), and whether it is an ENTRY or EXIT stamp. Return the data in a strict JSON format."
        },
        {
          role: "user",
          content: [
            { type: "text", text: "Extract all Indian immigration stamps from this image. Format as: { \"stamps\": [ { \"type\": \"ENTRY\" | \"EXIT\", \"date\": \"YYYY-MM-DD\", \"port\": \"string\" } ] }" },
            {
              type: "image_url",
              image_url: {
                "url": image,
              },
            },
          ],
        },
      ],
      response_format: { type: "json_object" }
    });

    return NextResponse.json(JSON.parse(response.choices[0].message.content || '{}'));
  } catch (error: any) {
    console.error('Error analyzing image:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
