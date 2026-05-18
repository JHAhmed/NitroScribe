import OpenAI from "openai"
import { z } from "zod"
import { zodResponseFormat } from "openai/helpers/zod"

const FormattedTranscriptSchema = z.object({
    roleLearningDevelopment: z
        .array(z.string())
        .describe(
            "Bullet points about the employee's role, learning, professional growth, training, skills development, work experience, and career aspirations"
        ),
    concernsConsiderations: z
        .array(z.string())
        .describe(
            "Bullet points about concerns, issues, challenges, problems faced, salary concerns, work-life balance issues, infrastructure problems, and areas needing attention"
        ),
    suggestionsAppreciations: z
        .array(z.string())
        .describe(
            "Bullet points about suggestions for improvement, appreciations, positive feedback, recommendations, and things the employee values or would like to see changed"
        ),
})

export type FormattedTranscript = z.infer<typeof FormattedTranscriptSchema>

export async function POST(request: Request) {
    try {
        let { transcription, openAIAPIKey } = await request.json()

        if (!transcription) {
            return Response.json(
                { message: "Missing transcription or API key" },
                { status: 400 }
            )
        }

        if (!openAIAPIKey) {
            openAIAPIKey = process.env.OPENAI_API_KEY
        }

        const openai = new OpenAI({ apiKey: openAIAPIKey })

        const completion = await openai.chat.completions.parse({
            model: "gpt-4o-mini",
            messages: [
                {
                    role: "system",
                    content: `You are an HR assistant that analyzes one-on-one employee meeting transcripts and extracts structured bullet points into exactly three categories.

**ROLE & LEARNING DEVELOPMENT**: Extract points about the employee's role, learning, professional growth, training, skills development, work experience, mentorship, career aspirations, workload comfort, and team dynamics.
Example bullet points:
1. "Regular check-ins with my mentor helped me settle in quickly"
2. "Feels the team is supportive and treats everyone fairly"
3. "Enjoys the freedom to plan the day"
4. "Has moved from bug fixes to owning a small feature"
5. "Would like to learn cloud infrastructure"

**CONCERNS / CONSIDERATIONS**: Extract points about concerns, issues, challenges, salary delays, work-life balance problems, infrastructure issues, communication gaps, and areas needing management attention.
Example bullet points:
1. "Would like earlier notice when payroll dates change"
2. "Feels the current pay band does not match the role"
3. "Finds it hard to switch off after work hours"
4. "Needs a fuller handover before taking on a new product"

**SUGGESTIONS / APPRECIATIONS**: Extract points about suggestions for improvement, appreciations, positive feedback, recommendations, and things the employee values.
Example bullet points:
1. "Set up a shared dashboard for error logs"
2. "The new meeting rooms have made collaboration easier"
3. "Publish the holiday calendar at the start of the year"
4. "Organise a quarterly team outing"

Keep each bullet point concise but informative. The bullet points need to be numbered. Preserve the employee's voice and specific details. If a category has no relevant content in the transcript, return an empty array for that category.`,
                },
                {
                    role: "user",
                    content: `Please analyze the following one-on-one meeting transcript and extract bullet points into the three categories:\n\n${transcription}`,
                },
            ],
            response_format: zodResponseFormat(
                FormattedTranscriptSchema,
                "formattedTranscript"
            ),
        })

        const parsed = completion.choices[0].message.parsed

        if (!parsed) {
            return Response.json(
                { message: "Failed to parse structured output from OpenAI" },
                { status: 500 }
            )
        }

        return Response.json({ formattedTranscript: parsed })
    } catch (error: unknown) {
        console.error("Format API error:", error)
        const message =
            error instanceof Error ? error.message : "An unknown error occurred"
        return Response.json({ message }, { status: 500 })
    }
}
