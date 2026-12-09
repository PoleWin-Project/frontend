import React, { useEffect, useState } from 'react';
import { View, ScrollView, RefreshControl, TouchableOpacity, Image, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/text';
import { Calendar, MapPin, Info, ChevronDown, ChevronUp } from 'lucide-react-native';
import { fetchCurrentWeekend, RaceSession, Prediction, Pronostic, fetchDrivers, Driver, fetchMyPronosticsHistory, fetchMeetings, MeetingItem } from '@/lib/api/meetings';
import { PredictionCard } from '@/components/game/PredictionCard';
import { PronosticHistoryCard } from '@/components/game/PronosticHistoryCard';
import { DemoModeCard } from '@/components/game/DemoModeCard';
import { DemoPredictionCard } from '@/components/game/DemoPredictionCard';
import { useDemo } from '@/providers/DemoContext';
import { CircuitTrack } from '@/components/calendar/CircuitTrack';
import { getCircuitTrack } from '@/lib/circuits';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { F1Loader } from '@/components/ui/F1Loader';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAuth } from '@/providers/AuthContext';
import { GuestPrompt } from '@/components/ui/GuestPrompt';
import { TourGuideZone } from 'rn-tourguide';
import { useScreenTour } from '@/hooks/usePoleWinTour';
import { tourStep } from '@/lib/onboarding';
import { useFocusEffect } from 'expo-router/react-navigation';

export default function PronosticsScreen() {
    const cardWidth = useWindowDimensions().width - 32;
    const { user, refreshProfile } = useAuth();

    useScreenTour('pronostics');

    const demo = useDemo();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [upcomingSessions, setUpcomingSessions] = useState<RaceSession[]>([]);
    const [predictionsMap, setPredictionsMap] = useState<Record<number, Prediction[]>>({});
    const [pronosticsMap, setPronosticsMap] = useState<Record<number, Pronostic | null>>({});
    const [driversMap, setDriversMap] = useState<Record<number, Driver[]>>({});
    const [nextMeeting, setNextMeeting] = useState<MeetingItem | null>(null);
    const [activeTab, setActiveTab] = useState('upcoming');
    const [history, setHistory] = useState<Pronostic[]>([]);
    const [historyFilter, setHistoryFilter] = useState<'ALL' | 'WON' | 'LOST' | 'PENDING'>('ALL');
    const [expandedGPs, setExpandedGPs] = useState<string[]>([]);

    const filteredHistory = history.filter(prono => {
        if (historyFilter === 'ALL') return true;
        if (historyFilter === 'WON') return prono.status === 'won';
        if (historyFilter === 'LOST') return prono.status === 'lost';
        if (historyFilter === 'PENDING') return prono.status === 'submitted';
        return true;
    });

    const groupedHistory = filteredHistory.reduce((acc, prono) => {
        const prediction = prono.prediction as any;
        const country = prediction?.session?.name ? prediction.session.name.split(' - ')[0] : 'Autres';
        const city = prediction?.session?.location;
        const sessionName = city && country !== 'Autres' ? `${country} - ${city}` : country;
        if (!acc[sessionName]) acc[sessionName] = [];
        acc[sessionName].push(prono);
        return acc;
    }, {} as Record<string, Pronostic[]>);

    const toggleGP = (gp: string) => {
        setExpandedGPs(prev => prev.includes(gp) ? prev.filter(g => g !== gp) : [...prev, gp]);
    };

    // Extrait le vrai nom de session depuis le format "{pays} - {session_name}"
    // ou retombe sur le champ `type`. Permet d'ignorer un `type` corrompu en DB.
    const realSessionName = (s: RaceSession): string => {
        if (s.name && s.name.includes(' - ')) {
            const parts = s.name.split(' - ');
            return parts[parts.length - 1].trim();
        }
        return s.type;
    };

    const refreshDrivers = React.useCallback(async (
        sessions: RaceSession[],
        seasonYear?: number,
        forceRefresh = false,
    ) => {
        // Si l'écran reste ouvert entre deux sessions, cibler automatiquement la
        // prochaine à venir (par exemple la Course après les Qualifications).
        const targetSession = sessions.find(
            session => new Date(session.dateStart).getTime() > Date.now(),
        ) ?? sessions[sessions.length - 1];
        if (!targetSession?.idCourseExternal) return;

        const drivers = await fetchDrivers(targetSession.idCourseExternal, seasonYear, forceRefresh);
        // En cas de panne OpenF1, conserver la dernière grille connue plutôt que
        // de vider une modale déjà utilisable.
        if (!drivers.length) return;

        setDriversMap(Object.fromEntries(
            sessions.map(session => [session.id, drivers]),
        ));
    }, []);

    const loadData = async (showInitialLoader = false, forceDriversRefresh = false) => {
        if (!user) {
            setLoading(false);
            setRefreshing(false);
            return;
        }
        if (showInitialLoader) setLoading(true);
        try {
            // Une seule requête locale remplace la cascade calendrier → sessions
            // → prédictions → pronostics. Elle suffit pour retirer le loader.
            const weekend = await fetchCurrentWeekend();
            const nextSessions = (weekend?.sessions ?? []).map(session => ({
                ...session,
                type: realSessionName(session),
            }));
            setUpcomingSessions(nextSessions);

            const preds: Record<number, Prediction[]> = {};
            const prons: Record<number, Pronostic | null> = {};
            for (const session of weekend?.sessions ?? []) {
                preds[session.id] = session.predictions;
                for (const prediction of session.predictions) {
                    prons[prediction.id] = prediction.pronostic;
                }
            }
            setPredictionsMap(preds);
            setPronosticsMap(prons);

            // Ces données enrichissent l'écran, mais ne doivent plus retarder son
            // affichage. Une seule liste de pilotes est partagée par les sessions
            // d'un même week-end (Sprint, Qualifications et Course).
            if (nextSessions.length > 0) {
                void refreshDrivers(nextSessions, weekend?.seasonYear, forceDriversRefresh);
            } else {
                setDriversMap({});
            }

            // Le calendrier OpenF1 ne sert plus qu'aux informations visuelles du
            // bandeau (tracé et image du circuit). Il arrive sans bloquer les cartes.
            void fetchMeetings()
                .then(meetings => {
                    const now = Date.now();
                    const futureMeetings = meetings
                        .filter(meeting => new Date(meeting.date_end).getTime() >= now)
                        .sort((a, b) => new Date(a.date_start).getTime() - new Date(b.date_start).getTime());
                    const location = weekend?.location?.toLocaleLowerCase('fr-FR');
                    const matching = location
                        ? futureMeetings.find(meeting => meeting.location.toLocaleLowerCase('fr-FR') === location)
                        : undefined;
                    setNextMeeting(matching ?? futureMeetings[0] ?? null);
                })
                .catch(() => setNextMeeting(null));

            // L'historique et le profil sont indépendants des cartes à venir.
            void fetchMyPronosticsHistory().then(setHistory).catch(() => setHistory([]));
            void refreshProfile().catch(() => {});
        } catch (error) {
            console.error('Failed to load game data:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        void loadData(true);
    }, []);

    useFocusEffect(
        React.useCallback(() => {
            if (!user || upcomingSessions.length === 0) return undefined;

            // Tant que l'écran reste visible, une grille plus récente est demandée
            // toutes les 30 secondes. La valeur connue reste affichée pendant l'appel.
            const timer = setInterval(() => {
                const seasonYear = new Date(upcomingSessions[0].dateStart).getFullYear();
                void refreshDrivers(upcomingSessions, seasonYear);
            }, 30_000);

            return () => clearInterval(timer);
        }, [refreshDrivers, upcomingSessions, user]),
    );

    const onRefresh = () => {
        setRefreshing(true);
        // Le geste manuel contourne le cache court pour vérifier immédiatement
        // si OpenF1 a publié un changement de pilote.
        void loadData(false, true);
    };

    if (!user) {
        return <GuestPrompt title="Pronostics" description="Connecte-toi pour pronostiquer les prochaines courses et défier tes amis !" />;
    }

    if (loading && !refreshing) {
        return (
            <View className="flex-1 bg-background items-center justify-center">
                <F1Loader />
            </View>
        );
    }

    const nextGP = upcomingSessions[0];
    const nextGPMeeting = nextMeeting;
    const track = nextGPMeeting ? getCircuitTrack(nextGPMeeting) : null;
    const circuitImage = nextGPMeeting?.circuit_image || '';

    return (
        <View className="flex-1 bg-background">
            <ScreenHeader title="Pronos Win" subtitle="Sessions & Pronostics" showPoints={true} />

            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
                <View className="mx-4 mt-4 mb-2">
                    <TabsList className="flex-row">
                        <TourGuideZone
                            zone={1}
                            tourKey="pronostics"
                            shape="rectangle"
                            style={{ flex: 1 }}
                            text={tourStep(1, 2, 'Fais ton prono', 'Onglet « À venir » : avant chaque course, tente de deviner le Top 3.')}
                        >
                            <TabsTrigger value="upcoming" className="flex-1">
                                <Text>À venir</Text>
                            </TabsTrigger>
                        </TourGuideZone>
                        <TourGuideZone
                            zone={2}
                            tourKey="pronostics"
                            shape="rectangle"
                            style={{ flex: 1 }}
                            text={tourStep(2, 2, 'Ton historique', 'Onglet « Historique » : tes anciens pronos et tes points de championnat.')}
                        >
                            <TabsTrigger value="history" className="flex-1">
                                <Text>Historique</Text>
                            </TabsTrigger>
                        </TourGuideZone>
                    </TabsList>
                </View>

                <TabsContent value="upcoming" className="flex-1">
                    <ScrollView
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ef4444" />}
                        showsVerticalScrollIndicator={false}
                    >
                        <View className="px-4 pt-4">
                            <DemoModeCard />
                            {demo.active && <DemoPredictionCard />}
                        </View>
                        {nextGP ? (
                            <View className="p-4 pt-0">
                                {/* Next GP Hero */}
                                <View className="bg-zinc-900 rounded-3xl overflow-hidden mb-6 border border-white/5 shadow-2xl relative">
                                        {track ? (
                                            <View className="absolute right-[8px] top-[48px] opacity-80" pointerEvents="none">
                                                <CircuitTrack points={track.points} width={120} height={120} color="white" strokeWidth={3} isAnimated={true} animatedColor="#39ff14" />
                                            </View>
                                        ) : circuitImage ? (
                                        <Image 
                                            source={{ uri: circuitImage }} 
                                            className="absolute right-[-30px] bottom-[-10px] w-56 h-56 opacity-20" 
                                            resizeMode="contain"
                                            style={{ tintColor: 'white' }}
                                        />
                                    ) : null}
                                    <View className="p-6 h-48 justify-between bg-black/40">
                                        <View className="flex-row justify-between items-start">
                                            <View className="bg-primary px-3 py-1 rounded-sm">
                                                <Text className="text-[10px] font-black uppercase text-white">Prochain Event</Text>
                                            </View>
                                            <View className="items-end">
                                                <Text className="text-white/60 text-xs font-bold uppercase tracking-widest">Saison 2026</Text>
                                            </View>
                                        </View>
                                        <View>
                                            <Text className="text-3xl font-black text-white uppercase italic leading-none mb-1" style={{ maxWidth: '62%' }} numberOfLines={1} adjustsFontSizeToFit>
                                                {nextGP.name.split(' - ')[0]}
                                            </Text>
                                            <View className="flex-row items-center">
                                                <MapPin size={14} color="#ef4444" />
                                                <Text className="text-white/80 text-sm font-medium ml-1">
                                                    {nextGP.location || nextGP.name.split(' - ')[0]}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                </View>

                                {/* Sessions & Predictions */}
                                <Text className="text-xs font-black text-muted-foreground uppercase tracking-[4px] mb-4 px-2">Sessions à venir</Text>

                                {upcomingSessions.map(session => (
                                    <View key={session.id} className="mb-8">
                                        <View className="flex-row items-center mb-4 px-2">
                                            <View className="w-8 h-8 rounded-full bg-primary/10 items-center justify-center mr-3 border border-primary/20">
                                                <Calendar size={16} color="#ef4444" />
                                            </View>
                                            <View>
                                                <Text className="text-base font-black text-foreground uppercase italic">{session.type}</Text>
                                                <Text className="text-[10px] text-muted-foreground font-bold uppercase">
                                                    {session.location ? `${session.location} • ` : ''}
                                                    {new Date(session.dateStart).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                                                </Text>
                                            </View>
                                        </View>

                                        {(() => {
                                            const allowed = ['POLE_POSITION', 'RACE_WINNER', 'SPRINT_WINNER', 'PODIUM', 'DNF', 'SAFETY_CAR', 'FASTEST_LAP'];
                                            const visible = (predictionsMap[session.id] || []).filter(p => allowed.includes(p.type));
                                            return visible.length > 0 ? (
                                                <ScrollView 
                                                    horizontal 
                                                    showsHorizontalScrollIndicator={false}
                                                    className="-mx-4"
                                                    contentContainerStyle={{ paddingHorizontal: 16 }}
                                                    snapToInterval={cardWidth + 16}
                                                    decelerationRate="fast"
                                                >
                                                    {visible.map((prediction, index) => (
                                                        <View key={prediction.id} style={{ width: cardWidth, marginRight: index === visible.length - 1 ? 0 : 16 }}>
                                                            <PredictionCard
                                                                prediction={prediction}
                                                                drivers={driversMap[session.id] || []}
                                                                initialPronostic={pronosticsMap[prediction.id] || null}
                                                                onRefresh={loadData}
                                                            />
                                                        </View>
                                                    ))}
                                                </ScrollView>
                                            ) : (
                                                <View className="bg-card/50 border border-border/20 rounded-2xl p-6 items-center border-dashed">
                                                    <Info size={24} color="#9ca3af" className="mb-2" />
                                                    <Text className="text-muted-foreground text-center text-xs font-medium">
                                                        Aucun pronostic disponible pour cette session.
                                                    </Text>
                                                </View>
                                            );
                                        })()}
                                    </View>
                                ))}
                            </View>
                        ) : (
                            <View className="flex-1 items-center justify-center p-12 mt-20">
                                <View className="w-16 h-16 bg-muted rounded-full items-center justify-center mb-4">
                                    <Info size={32} color="#9ca3af" />
                                </View>
                                <Text className="text-lg font-bold text-foreground mb-2 text-center">{nextMeeting ? nextMeeting.meeting_name : 'Pas d’événement détecté'}</Text>
                                <Text className="text-muted-foreground text-center text-sm">
                                    {nextMeeting ? 'Les pronostics de ce Grand Prix ne sont pas encore disponibles. Reviens bientôt !' : 'Le calendrier F1 est en cours de mise à jour. Reviens bientôt !'}
                                </Text>
                            </View>
                        )}
                    </ScrollView>
                </TabsContent>
                <TabsContent value="history" className="flex-1">
                    <View className="flex-row px-4 mt-2 mb-4 gap-2">
                        {['ALL', 'WON', 'LOST', 'PENDING'].map((filter) => {
                            const labels: Record<string, string> = { ALL: 'Tous', WON: 'Gagnés', LOST: 'Perdus', PENDING: 'En cours' };
                            const isActive = historyFilter === filter;
                            return (
                                <TouchableOpacity 
                                    key={filter}
                                    onPress={() => setHistoryFilter(filter as any)}
                                    className={`px-3 py-1.5 rounded-full border ${isActive ? 'bg-primary/20 border-primary' : 'bg-muted/20 border-border/50'}`}
                                >
                                    <Text className={`text-xs font-bold ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                                        {labels[filter]}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    <ScrollView
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ef4444" />}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ padding: 16, paddingBottom: 40, paddingTop: 0 }}
                    >
                        {Object.keys(groupedHistory).length > 0 ? (
                            Object.entries(groupedHistory).map(([gpName, pronos]) => {
                                const isExpanded = expandedGPs.includes(gpName);
                                const wonCount = pronos.filter(p => p.status === 'won').length;
                                return (
                                    <View key={gpName} className="mb-4">
                                        <TouchableOpacity 
                                            onPress={() => toggleGP(gpName)}
                                            className="bg-zinc-900 border border-white/5 p-4 rounded-2xl flex-row items-center justify-between"
                                        >
                                            <View className="flex-row items-center flex-1">
                                                <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center mr-3 border border-primary/20">
                                                    <MapPin size={18} color="#ef4444" />
                                                </View>
                                                <View>
                                                    <Text className="text-base font-black text-white uppercase italic">{gpName}</Text>
                                                    <Text className="text-xs text-muted-foreground font-bold uppercase">{pronos.length} pronos • {wonCount} corrects</Text>
                                                </View>
                                            </View>
                                            {isExpanded ? <ChevronUp size={20} color="#9ca3af" /> : <ChevronDown size={20} color="#9ca3af" />}
                                        </TouchableOpacity>
                                        
                                        {isExpanded && (
                                            <View className="mt-3 pl-2 pr-1">
                                                {pronos.map(prono => (
                                                    <PronosticHistoryCard key={prono.id} pronostic={prono} />
                                                ))}
                                            </View>
                                        )}
                                    </View>
                                );
                            })
                        ) : (
                            <View className="flex-1 items-center justify-center p-12 mt-10">
                                <View className="w-16 h-16 bg-muted rounded-full items-center justify-center mb-4">
                                    <Info size={32} color="#9ca3af" />
                                </View>
                                <Text className="text-lg font-bold text-foreground mb-2 text-center">Aucun pronostic</Text>
                                <Text className="text-muted-foreground text-center text-sm">
                                    {historyFilter === 'ALL' 
                                        ? "Tu n'as pas encore fait de pronostics." 
                                        : "Aucun pronostic ne correspond à ce filtre."}
                                </Text>
                            </View>
                        )}
                    </ScrollView>
                </TabsContent>
            </Tabs>
        </View>
    );
}
