import type { Meta, StoryObj } from "@storybook/react";
import { ChatBubble } from "../components/ChatBubble";

const meta: Meta<typeof ChatBubble> = {
  title: "Components/ChatBubble",
  component: ChatBubble,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof ChatBubble>;

export const UserMessage: Story = {
  args: {
    message: {
      id: "1",
      role: "user",
      content: "Build a landing page for a SaaS product with a hero section and CTA.",
      timestamp: new Date(),
      toolCalls: [],
    },
  },
};

export const AssistantMessage: Story = {
  args: {
    message: {
      id: "2",
      role: "assistant",
      content:
        "I'll create a beautiful landing page for your SaaS product. Starting with the hero section and call-to-action button.",
      timestamp: new Date(),
      toolCalls: [],
    },
  },
};

export const AssistantWithToolCalls: Story = {
  args: {
    message: {
      id: "3",
      role: "assistant",
      content: "Creating your landing page now. I've set up the main structure.",
      timestamp: new Date(),
      toolCalls: [
        { toolName: "createFile", args: { location: "src/App.tsx" } },
        { toolName: "updateFile", args: { location: "src/index.css" } },
      ],
    },
  },
};

export const AssistantStreaming: Story = {
  args: {
    message: {
      id: "4",
      role: "assistant",
      content: "",
      timestamp: new Date(),
      toolCalls: [],
    },
  },
};
