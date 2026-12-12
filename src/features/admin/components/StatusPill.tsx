import React from 'react';
import { PublicationStatus } from '@features/booking';
import { Pill } from './kit';

const LABEL: Record<PublicationStatus, { label: string; tone: 'good' | 'neutral' | 'warn' }> = {
  published: { label: 'Published', tone: 'good' },
  draft: { label: 'Draft', tone: 'warn' },
  archived: { label: 'Archived', tone: 'neutral' },
};

export const StatusPill = ({ status }: { status: PublicationStatus }) => (
  <Pill label={LABEL[status].label} tone={LABEL[status].tone} testID={`status-${status}`} />
);
