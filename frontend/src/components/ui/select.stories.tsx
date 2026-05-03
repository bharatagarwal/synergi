import type { Meta, StoryObj } from "@storybook/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";

const meta: Meta<typeof Select> = {
  title: "UI/Select",
  component: Select,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Select>;

export const Default: Story = {
  render: () => (
    <Select>
      <SelectTrigger>
        <SelectValue placeholder="Select an option" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="option1">Option 1</SelectItem>
        <SelectItem value="option2">Option 2</SelectItem>
        <SelectItem value="option3">Option 3</SelectItem>
      </SelectContent>
    </Select>
  ),
};

export const Priority: Story = {
  render: () => (
    <Select defaultValue="p1">
      <SelectTrigger aria-label="Priority">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="p0">P0 - Critical</SelectItem>
        <SelectItem value="p1">P1 - High</SelectItem>
        <SelectItem value="p2">P2 - Normal</SelectItem>
      </SelectContent>
    </Select>
  ),
};

export const Status: Story = {
  render: () => (
    <Select defaultValue="todo">
      <SelectTrigger aria-label="Status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="todo">To Do</SelectItem>
        <SelectItem value="in_progress">In Progress</SelectItem>
        <SelectItem value="done">Done</SelectItem>
      </SelectContent>
    </Select>
  ),
};

export const WithLabel: Story = {
  render: () => (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-stone-700">Assignee</span>
      <Select>
        <SelectTrigger aria-label="Assignee">
          <SelectValue placeholder="Select assignee" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="unassigned">Unassigned</SelectItem>
          <SelectItem value="alice">Alice</SelectItem>
          <SelectItem value="bob">Bob</SelectItem>
          <SelectItem value="carol">Carol</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
};
