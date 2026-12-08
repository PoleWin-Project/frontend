import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Trophy, ChevronLeft } from 'lucide-react-native';
import { useAuth } from '@/providers/AuthContext';
import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';

interface ScreenHeaderProps {
    title: string;
    subtitle?: string;
    showPoints?: boolean;
    showBack?: boolean;
}

export function ScreenHeader({ title, subtitle, showPoints = false, showBack = false }: ScreenHeaderProps) {
    const { user } = useAuth();
    const router = useRouter();

    // Split title to highlight the last word in primary color (e.g., "Pronos Win")
    const words = title.split(' ');
    const lastWord = words.pop();
    const firstPart = words.join(' ');

    return (
        <SafeAreaView edges={['top']} className="bg-card">
            <View className="px-6 py-4 flex-row items-center justify-between border-b border-border/10">
                {showBack && (
                    <Pressable onPress={() => router.back()} className="mr-3 mt-1 active:opacity-70 p-1 -ml-2 rounded-full">
                        <ChevronLeft size={24} color="#E10600" />
                    </Pressable>
                )}
                <View className="flex-1 mr-3">
                    <Text className="text-3xl font-black italic uppercase tracking-tighter text-foreground" numberOfLines={1} adjustsFontSizeToFit>
                        {firstPart} <Text className="text-primary">{lastWord}</Text>
                    </Text>
                    {subtitle && (
                        <Text className="text-[10px] text-muted-foreground font-bold uppercase tracking-[2px] mt-0.5">
                            {subtitle}
                        </Text>
                    )}
                </View>

                {/* Pastille : points de CHAMPIONNAT (classement). Ce n'est pas un solde à dépenser. */}
                {showPoints && (
                    <View className="flex-row items-center bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20 flex-shrink-0">
                        <Trophy size={14} color="#ef4444" />
                        <Text className="text-sm font-bold text-primary ml-2 tracking-tight">
                            {(user?.championshipPoints ?? 0).toLocaleString()} pts
                        </Text>
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}
