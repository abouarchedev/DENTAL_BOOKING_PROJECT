<?php

namespace Database\Seeders;

use App\Models\Service;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DentalCareSeeder extends Seeder
{
    public function run(): void
    {
        $catalogue = [
            'Consultation et prévention' => [
                ['Consultation dentaire', 30, 250, 'Premier examen des dents et des gencives, échange sur votre motif de visite et plan de soins si nécessaire.'],
                ['Contrôle dentaire', 20, 200, 'Examen de suivi des dents, des gencives et des restaurations existantes.'],
                ['Détartrage et polissage', 45, 450, 'Séance de nettoyage professionnel pour retirer le tartre et polir les surfaces dentaires.'],
            ],
            'Soins conservateurs' => [
                ['Traitement de carie au composite', 45, 550, 'Restauration d’une dent avec un composite de teinte dentaire. Tarif indicatif par dent.'],
                ['Bilan de dent fracturée', 30, 300, 'Examen de la dent et discussion des options de restauration. Le prix couvre le bilan.'],
            ],
            'Endodontie' => [
                ['Bilan endodontique', 30, 350, 'Évaluation de la pulpe et des racines pour déterminer si un traitement de canal est indiqué.'],
                ['Traitement de canal', 60, 1100, 'Première séance de traitement canalaire après indication du dentiste. Le coût total dépend de la dent et du nombre de séances.'],
            ],
            'Soins des gencives' => [
                ['Bilan parodontal', 40, 400, 'Examen des gencives et des tissus qui soutiennent les dents, avec proposition de suivi.'],
                ['Suivi parodontal', 40, 450, 'Contrôle de l’état des gencives et entretien selon le plan de soins établi.'],
            ],
            'Chirurgie buccale' => [
                ['Extraction dentaire simple', 40, 500, 'Créneau pour une extraction simple si le dentiste confirme l’indication. Tarif indicatif par dent.'],
                ['Bilan des dents de sagesse', 30, 300, 'Examen de la position des dents de sagesse et évaluation des options. Tarif du bilan, chirurgie sur devis.'],
            ],
            'Prothèses et implants' => [
                ['Bilan prothétique', 30, 350, 'Examen et discussion des options de restauration : couronne, bridge ou prothèse amovible. Fabrication et pose sur devis.'],
                ['Bilan implantaire', 40, 400, 'Examen avant remplacement d’une dent par un implant. Imagerie complémentaire, chirurgie et prothèse sur devis.'],
            ],
            'Orthodontie et gouttières' => [
                ['Bilan orthodontique', 40, 400, 'Examen de l’alignement et de l’occlusion. Les bagues, aligneurs et appareils font l’objet d’un devis.'],
                ['Bilan pour gouttière occlusale', 30, 300, 'Évaluation du serrage ou du grincement des dents. La gouttière sur mesure est chiffrée après examen.'],
            ],
            'Soins pour enfants' => [
                ['Consultation dentaire enfant', 30, 250, 'Examen adapté à l’enfant, suivi des dents de lait et des dents permanentes, et conseils de prévention.'],
                ['Scellement de sillons', 30, 300, 'Protection des sillons d’une dent permanente lorsque le dentiste l’indique. Tarif indicatif par dent.'],
                ['Fluoration professionnelle', 25, 250, 'Application d’un vernis fluoré selon le risque de carie évalué en consultation.'],
            ],
            'Esthétique du sourire' => [
                ['Bilan esthétique du sourire', 30, 300, 'Discussion des attentes et examen avant un éclaircissement, des facettes ou des retouches au composite.'],
                ['Éclaircissement dentaire', 60, 2000, 'Séance au cabinet si le bilan dentaire confirme que le soin est adapté.'],
            ],
            'Urgences dentaires' => [
                ['Consultation pour douleur dentaire', 30, 350, 'Examen pour identifier la cause de la douleur. Le traitement éventuel est chiffré séparément.'],
                ['Consultation pour dent ou prothèse cassée', 30, 350, 'Examen d’une dent, couronne ou restauration endommagée. Réparation ou remplacement sur devis.'],
            ],
        ];

        DB::transaction(function () use ($catalogue): void {
            foreach ($catalogue as $category => $services) {
                foreach ($services as [$name, $duration, $price, $description]) {
                    Service::firstOrCreate(['name' => $name], [
                        'category' => $category,
                        'duration_minutes' => $duration,
                        'price' => $price,
                        'description' => $description,
                        'is_active' => true,
                    ]);
                }
            }
        });
    }
}
