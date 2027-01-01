import { View } from 'react-native';

import {
  AppScreen,
  BodyText,
  Card,
  PageHeader,
  SectionTitle,
  palette,
} from '@/components/ui';
import { areasOfFocus, clubInfo } from '@/content/club';

export default function ClubScreen() {
  return (
    <AppScreen>
      <PageHeader
        eyebrow="About"
        title={clubInfo.shortName}
        subtitle={`${clubInfo.location} · Chartered ${clubInfo.chartered}`}
        showBack
      />
      <View style={{ padding: 16 }}>
        <Card>
          <SectionTitle>About the club</SectionTitle>
          {clubInfo.about.map((paragraph) => (
            <BodyText key={paragraph.slice(0, 24)} style={{ marginBottom: 10 }}>
              {paragraph}
            </BodyText>
          ))}
        </Card>
        <Card>
          <SectionTitle>Meetings</SectionTitle>
          <BodyText style={{ color: palette.navy, fontWeight: '700' }}>
            {clubInfo.meetingDay} at {clubInfo.meetingTime}
          </BodyText>
          <BodyText style={{ marginTop: 4 }}>{clubInfo.meetingVenue}</BodyText>
          <BodyText muted style={{ marginTop: 6 }}>
            Email {clubInfo.email} to confirm a visit before travelling.
          </BodyText>
        </Card>
        <Card>
          <SectionTitle>Areas of focus</SectionTitle>
          {areasOfFocus.map((area) => (
            <BodyText key={area} style={{ marginBottom: 4 }}>
              • {area}
            </BodyText>
          ))}
        </Card>
      </View>
    </AppScreen>
  );
}
