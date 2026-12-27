// A bundled gazetteer: place name to coordinates, with no network call.
//
// This replaced a live geocoding service. Distance ranking is the whole product, so every
// listing that arrives as a place name rather than coordinates has to be resolved, and doing
// that over the network made the core feature depend on a free keyless endpoint with no SLA.
// Under sustained use that endpoint began refusing connections outright, a socket-level
// TypeError rather than a timeout, and on single sequential requests too. Had that happened
// in production it would have silently dropped listings for real students, and the failure
// would have read as "there are no internships near you".
//
// The US table is the Census Bureau's 2023 national place gazetteer: a work of the federal
// government, so public domain, with no key, no attribution requirement, no rate limit, and
// more authoritative for US places than a crowd-sourced geocoder.
// Source: https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2023_Gazetteer/
//
// The world table is small and hand-listed. Employer boards are overwhelmingly US, and an
// office abroad falls outside any student's commute radius regardless, so it exists to place
// those listings rather than to be comprehensive.

export interface LatLng {
  lat: number;
  lng: number;
}

// "Boston, Massachusetts" and "Boston, MA" are the same place; both shapes appear in board data.
const STATE_ABBR: Record<string, string> = {
  alabama: "al", alaska: "ak", arizona: "az", arkansas: "ar", california: "ca",
  colorado: "co", connecticut: "ct", delaware: "de", "district of columbia": "dc",
  florida: "fl", georgia: "ga", hawaii: "hi", idaho: "id", illinois: "il",
  indiana: "in", iowa: "ia", kansas: "ks", kentucky: "ky", louisiana: "la",
  maine: "me", maryland: "md", massachusetts: "ma", michigan: "mi", minnesota: "mn",
  mississippi: "ms", missouri: "mo", montana: "mt", nebraska: "ne", nevada: "nv",
  "new hampshire": "nh", "new jersey": "nj", "new mexico": "nm", "new york": "ny",
  "north carolina": "nc", "north dakota": "nd", ohio: "oh", oklahoma: "ok",
  oregon: "or", pennsylvania: "pa", "rhode island": "ri", "south carolina": "sc",
  "south dakota": "sd", tennessee: "tn", texas: "tx", utah: "ut", vermont: "vt",
  virginia: "va", washington: "wa", "west virginia": "wv", wisconsin: "wi",
  wyoming: "wy", "puerto rico": "pr", "d c": "dc", dc: "dc",
};

// Tab-separated "name<TAB>state<TAB>lat<TAB>lng", parsed once per warm instance.
const US_RAW = `Aaronsburg	PA	40.9042	-77.4513
Abanda	AL	33.0916	-85.527
Abbeville	AL	31.5647	-85.2591
Abbeville	GA	31.9926	-83.3065
Abbeville	LA	29.9754	-92.1272
Abbeville	MS	34.5034	-89.5025
Abbeville	SC	34.1785	-82.3777
Abbotsford	WI	44.9435	-90.3173
Abbott	TX	31.8851	-97.0741
Abbottstown	PA	39.8818	-76.9928
Abbs Valley	VA	37.2354	-81.4601
Abbyville	KS	37.9706	-98.203
Abercrombie	ND	46.447	-96.7296
Aberdeen	ID	42.9441	-112.8384
Aberdeen	IN	41.4418	-87.1166
Aberdeen	MD	39.5164	-76.1745
Aberdeen	MS	33.8283	-88.5547
Aberdeen	NC	35.1346	-79.4355
Aberdeen	OH	38.6717	-83.7709
Aberdeen	SD	45.4647	-98.4681
Aberdeen	WA	46.9752	-123.8114
Aberdeen Gardens	WA	47.0573	-123.7779
Aberdeen Proving Ground	MD	39.4542	-76.1335
Abernathy	TX	33.8268	-101.8521
Abeytas	NM	34.4652	-106.8138
Abie	NE	41.3341	-96.9497
Abilene	KS	38.9245	-97.228
Abilene	TX	32.4545	-99.7381
Abingdon	IL	40.8038	-90.4009
Abingdon	MD	39.4635	-76.2731
Abingdon	VA	36.7067	-81.9716
Abington	IN	39.7331	-84.968
Abington	MA	42.1158	-70.9566
Abiquiu	NM	36.2017	-106.3239
Abita Springs	LA	30.4735	-90.0203
Abney Crossroads	SC	34.5064	-80.5107
Abram	TX	26.2116	-98.4119
Abrams	WI	44.7796	-88.0604
Absarokee	MT	45.5276	-109.4558
Absecon	NJ	39.4236	-74.493
Absecon Highlands	NJ	39.4427	-74.4702
Acacia Villas	FL	26.6457	-80.1104
Acala	TX	31.3344	-105.9028
Acalanes Ridge	CA	37.9047	-122.0786
Acampo	CA	38.1735	-121.2799
Accident	MD	39.6257	-79.32
Accokeek	MD	38.6765	-77.0005
Accomac	VA	37.7196	-75.6678
Accord	NY	41.8015	-74.2303
Accoville	WV	37.7647	-81.8269
Aceitunas	PR	18.4455	-67.0669
Acequia	ID	42.6683	-113.5973
Achille	OK	33.8353	-96.3888
Ackerly	TX	32.5251	-101.7158
Ackerman	MS	33.3106	-89.1702
Ackermanville	PA	40.834	-75.2265
Ackley	IA	42.5517	-93.0523
Ackworth	IA	41.3642	-93.4723
Acme	WA	48.7164	-122.21
Acomita Lake	NM	35.0689	-107.6146
Acorn	AR	34.6388	-94.2001
Acosta	PA	40.11	-79.0699
Acres Green	CO	39.5557	-104.8958
Acton	CA	34.4961	-118.1839
Acton	MT	45.9289	-108.6787
Acushnet Center	MA	41.685	-70.9067
Acworth	GA	34.062	-84.6811
Ada	KS	39.1622	-97.8859
Ada	MN	47.2989	-96.5165
Ada	OH	40.7681	-83.8252
Ada	OK	34.7679	-96.6691
Adair	IA	41.5002	-94.6441
Adair	IL	40.4183	-90.4974
Adair	OK	36.4364	-95.2734
Adair	OR	44.6707	-123.216
Adairsville	GA	34.3708	-84.9212
Adairville	KY	36.675	-86.8582
Adak	AK	51.9099	-176.5981
Adams	IL	39.8709	-91.1998
Adams	IN	39.3825	-85.5613
Adams	MA	42.6291	-73.1187
Adams	MN	43.5654	-92.719
Adams	ND	48.4205	-98.074
Adams	NE	40.459	-96.5074
Adams	NY	43.8102	-76.023
Adams	OK	36.7546	-101.0752
Adams	OR	45.7664	-118.5641
Adams	TN	36.5828	-87.0651
Adams	WI	43.9552	-89.8165
Adams Center	NY	43.87	-75.9887
Adams Lake	IN	41.55	-85.3295
Adams Run	SC	32.7219	-80.3466
Adamsburg	PA	40.3124	-79.6543
Adamson	OK	34.9248	-95.5476
Adamstown	MD	39.307	-77.4693
Adamstown	PA	40.2445	-76.0647
Adamsville	AL	33.6023	-86.9715
Adamsville	OH	40.0689	-81.8826
Adamsville	PA	41.5111	-80.3715
Adamsville	TN	35.2375	-88.3784
Addieville	IL	38.3913	-89.4865
Addington	OK	34.2431	-97.9661
Addis	LA	30.3695	-91.2636
Addison	AL	34.2027	-87.178
Addison	IL	41.9308	-88.009
Addison	MI	41.9859	-84.3491
Addison	NY	42.1063	-77.232
Addison	PA	39.7452	-79.3343
Addison	TX	32.9637	-96.8338
Addison (Webster Springs)	WV	38.4777	-80.4053
Addy	WA	48.3589	-117.8372
Addyston	OH	39.1381	-84.7128
Adel	GA	31.1248	-83.4255
Adel	IA	41.6094	-94.0127
Adelanto	CA	34.5809	-117.4395
Adeline	IL	42.1406	-89.4919
Adelino	NM	34.7064	-106.7318
Adell	WI	43.6204	-87.9459
Adelphi	MD	38.9971	-76.9668
Adelphi	OH	39.4645	-82.7461
Adena	OH	40.2167	-80.8762
Adin	CA	41.1993	-120.9568
Adjuntas	PR	18.1638	-66.7235
Admire	KS	38.641	-96.102
Adona	AR	35.0399	-92.8991
Adrian	GA	32.53	-82.5915
Adrian	MI	41.8988	-84.0448
Adrian	MN	43.6336	-95.9328
Adrian	MO	38.3963	-94.343
Adrian	OR	43.7408	-117.0709
Adrian	TX	35.2741	-102.6672
Adrian	WV	38.9069	-80.2729
Advance	IN	39.9956	-86.6199
Advance	MI	45.2177	-85.0786
Advance	MO	37.1037	-89.9117
Advance	NC	35.9458	-80.3922
Adwolf	VA	36.798	-81.5936
Aetna Estates	CO	39.7381	-104.6732
Affton	MO	38.5499	-90.3264
Afton	IA	41.0276	-94.1953
Afton	MN	44.8988	-92.8191
Afton	NY	42.2292	-75.5247
Afton	OK	36.6965	-94.9575
Afton	VA	38.0222	-78.8334
Afton	WY	42.7263	-110.932
Agar	SD	44.8397	-100.0734
Agawam	MA	42.0639	-72.653
Agency	IA	40.997	-92.3073
Agency	MO	39.6555	-94.7483
Agency	SD	45.5813	-97.072
Agenda	KS	39.7066	-97.4322
Ages	KY	36.8594	-83.2416
Agnew	NE	41.0142	-96.8143
Agoura Hills	CA	34.1489	-118.7639
Agra	KS	39.7613	-99.1194
Agra	OK	35.8949	-96.8702
Agricola	MS	30.8138	-88.5249
Agua Dulce	CA	34.5017	-118.3207
Agua Dulce	TX	31.6549	-106.1369
Agua Fria	NM	35.6616	-106.0148
Aguada	PR	18.3803	-67.1884
Aguadilla	PR	18.4384	-67.1548
Aguanga	CA	33.4522	-116.8555
Aguas Buenas	PR	18.2582	-66.1064
Aguas Claras	PR	18.2447	-65.6662
Aguila	AZ	33.9374	-113.1673
Aguilar	CO	37.4036	-104.655
Aguilares	TX	27.4516	-99.0932
Aguilita	PR	18.0285	-66.5341
Ahmeek	MI	47.2984	-88.3971
Ahoskie	NC	36.2841	-76.9901
Ahtanum	WA	46.5572	-120.614
Ahuimanu	HI	21.4379	-157.8403
Ahwahnee	CA	37.3654	-119.7166
Ai	OH	41.6261	-83.9427
Aibonito	PR	18.1401	-66.2664
Aiea	HI	21.3853	-157.9247
Aiken	SC	33.5316	-81.7251
Ailey	GA	32.1884	-82.5756
Ainaloa	HI	19.5215	-154.9944
Ainsworth	IA	41.2901	-91.5543
Ainsworth	NE	42.5484	-99.8575
Air Force Academy	CO	38.9942	-104.8639
Airmont	NY	41.0992	-74.0979
Airport	CA	37.6339	-120.972
Airport Drive	MO	37.1405	-94.5162
Airport Heights	TX	26.4087	-98.8367
Airport Road Addition	TX	27.219	-98.0981
Airway Heights	WA	47.6459	-117.5792
Aitkin	MN	46.5266	-93.705
Ajo	AZ	32.3923	-112.8839
Ak Chin	AZ	32.2873	-112.0091
Ak-Chin	AZ	33.0196	-112.0809
Akaska	SD	45.331	-100.1209
Akeley	MN	47.0004	-94.7282
Akhiok	AK	56.9483	-154.2153
Akiachak	AK	60.921	-161.4022
Akiak	AK	60.9128	-161.2162
Akins	OK	35.504	-94.6668
Akron	AL	32.8791	-87.7409
Akron	CO	40.1635	-103.2203
Akron	IA	42.8268	-96.557
Akron	IN	41.0388	-86.0249
Akron	MI	43.5667	-83.5143
Akron	NY	43.018	-78.4978
Akron	OH	41.0805	-81.5214
Akron	PA	40.1578	-76.2034
Akutan	AK	54.14	-165.763
Akwesasne	NY	44.9686	-74.666
Alabaster	AL	33.2144	-86.8231
Alachua	FL	29.7652	-82.4751
Alafaya	FL	28.5284	-81.1857
Alakanuk	AK	62.711	-164.6497
Alamance	NC	36.0278	-79.489
Alameda	CA	37.7419	-122.2599
Alamillo	NM	34.2519	-106.9158
Alamo	CA	37.8548	-122.0136
Alamo	GA	32.1476	-82.7798
Alamo	IN	39.9834	-87.0552
Alamo	ND	48.582	-103.4674
Alamo	NM	34.4184	-107.5125
Alamo	NV	37.377	-115.1678
Alamo	TN	35.7829	-89.1169
Alamo	TX	26.181	-98.1175
Alamo Beach	TX	28.5723	-96.5642
Alamo Heights	TX	29.4828	-98.4682
Alamo Lake	AZ	34.2559	-113.5003
Alamogordo	NM	32.8836	-105.9636
Alamosa	CO	37.4745	-105.877
Alamosa East	CO	37.4767	-105.8397
Alanreed	TX	35.212	-100.7326
Alanson	MI	45.4425	-84.7869
Alapaha	GA	31.3831	-83.2237
Alatna	AK	66.5638	-152.8385
Alba	MI	44.9786	-84.9695
Alba	MO	37.2372	-94.4176
Alba	PA	41.7059	-76.8276
Alba	TX	32.7867	-95.6325
Albany	CA	37.8907	-122.3181
Albany	GA	31.5781	-84.1762
Albany	IL	41.7861	-90.2164
Albany	IN	40.306	-85.2322
Albany	KY	36.6905	-85.1355
Albany	LA	30.4992	-90.5838
Albany	MN	45.6267	-94.5632
Albany	MO	40.2479	-94.3335
Albany	NY	42.6657	-73.7984
Albany	OH	39.2265	-82.1947
Albany	OK	33.8745	-96.1552
Albany	OR	44.6269	-123.0967
Albany	TX	32.7273	-99.2957
Albany	VT	44.7299	-72.3818
Albany	WI	42.7071	-89.4369
Albany	WY	41.1869	-106.1255
Albee	SD	45.0513	-96.5535
Albemarle	NC	35.3581	-80.1912
Albers	IL	38.5436	-89.6173
Albert	IA	42.7816	-94.9491
Albert	KS	38.454	-99.0111
Albert Lea	MN	43.6543	-93.3641
Alberta	MN	45.5749	-96.0504
Alberta	VA	36.854	-77.894
Alberton	MT	47.0044	-114.4853
Albertson	NY	40.7716	-73.6482
Albertville	AL	34.2631	-86.2107
Albertville	MN	45.236	-93.6627
Albia	IA	41.0265	-92.8038
Albin	WY	41.4169	-104.1015
Albion	CA	39.2253	-123.7576
Albion	IA	42.1125	-92.9886
Albion	ID	42.4098	-113.5804
Albion	IL	38.3766	-88.0576
Albion	IN	41.3966	-85.4187
Albion	MI	42.2479	-84.7592
Albion	NE	41.6872	-97.9987
Albion	NY	43.246	-78.1902
Albion	OK	34.6621	-95.0994
Albion	PA	41.89	-80.3648
Albion	WA	46.7916	-117.2512
Albright	WV	39.4947	-79.6398
Albrightsville	PA	41.0117	-75.6068
Albuquerque	NM	35.1048	-106.6468
Alburgh	VT	44.9767	-73.3026
Alburnett	IA	42.1489	-91.6201
Alburtis	PA	40.5066	-75.6002
Alcalde	NM	36.0854	-106.0575
Alcan Border	AK	62.7031	-141.1936
Alcester	SD	43.0276	-96.6268
Alcoa	TN	35.807	-83.973
Alcolu	SC	33.7591	-80.2249
Alcorn State University	MS	31.8792	-91.1406
Alcova	WY	42.5533	-106.7295
Alda	NE	40.8666	-98.4679
Aldan	PA	39.9224	-75.2881
Alden	IA	42.5116	-93.3803
Alden	IL	42.4586	-88.5185
Alden	KS	38.2438	-98.3117
Alden	MI	44.8792	-85.273
Alden	MN	43.6675	-93.5698
Alden	NY	42.8989	-78.4946
Alder	MT	45.3216	-112.1092
Alder	WA	46.782	-122.2612
Alderpoint	CA	40.1613	-123.6157
Alderson	OK	34.9006	-95.6894
Alderson	WV	37.7297	-80.642
Alderton	WA	47.1763	-122.2224
Alderwood Manor	WA	47.8146	-122.2673
Aldie	VA	38.9761	-77.648
Aldine	TX	29.9134	-95.3774
Aldora	GA	33.0504	-84.1776
Aldrich	MN	46.3747	-94.9394
Aldrich	MO	37.5487	-93.5511
Aledo	IL	41.1986	-90.7464
Aledo	TX	32.6974	-97.6069
Aleknagik	AK	59.289	-158.6643
Aleneva	AK	58.0591	-152.909
Alex	OK	34.9228	-97.7763
Alexander	AL	32.9167	-85.9406
Alexander	AR	34.6186	-92.4512
Alexander	IA	42.8044	-93.4786
Alexander	IL	39.7218	-90.0368
Alexander	KS	38.4694	-99.553
Alexander	ND	47.8381	-103.6432
Alexander	NY	42.902	-78.2591
Alexandria	AL	33.7608	-85.872
Alexandria	IN	40.263	-85.6737
Alexandria	KY	38.9678	-84.3846
Alexandria	LA	31.2934	-92.4702
Alexandria	MN	45.8772	-95.377
Alexandria	MO	40.3599	-91.4594
Alexandria	NE	40.2475	-97.3878
Alexandria	OH	40.0903	-82.6125
Alexandria	PA	40.5584	-78.0999
Alexandria	SD	43.654	-97.7799
Alexandria	TN	36.0791	-86.0381
Alexandria	VA	38.8193	-77.0837
Alexandria Bay	NY	44.3372	-75.9227
Alexis	IL	41.0629	-90.5554
Alexis	NC	35.3943	-81.1231
Alfarata	PA	40.6619	-77.4559
Alford	FL	30.6966	-85.3957
Alford	IN	38.4932	-87.2462
Alfordsville	IN	38.5603	-86.9486
Alfred	ME	43.4786	-70.7271
Alfred	NY	42.2543	-77.7896
Alfred	TX	27.8741	-97.9799
Alger	OH	40.7098	-83.844
Alger	WA	48.6103	-122.3293
Algiers	VT	42.82	-72.5796
Algodones	NM	35.3707	-106.4889
Algoma	MS	34.1795	-89.0381
Algoma	WI	44.6057	-87.448
Algona	IA	43.0763	-94.2317
Algona	WA	47.282	-122.2505
Algonac	MI	42.6209	-82.5339
Algonquin	IL	42.1595	-88.3219
Algonquin	MD	38.5899	-76.0916
Algood	TN	36.2	-85.4468
Alhambra	CA	34.0836	-118.1364
Alhambra	IL	38.8874	-89.7369
Alhambra Valley	CA	37.9667	-122.136
Ali Chuk	AZ	31.8169	-112.5584
Ali Chukson	AZ	31.9115	-111.8016
Ali Molina	AZ	31.9025	-111.7804
Alianza	PR	18.4534	-66.8556
Alice	ND	46.76	-97.5562
Alice	TX	27.7556	-98.0658
Alice Acres	TX	27.7119	-98.108
Aliceville	AL	33.1237	-88.1593
Alicia	AR	35.8929	-91.0834
Aline	OK	36.5097	-98.4487
Aliquippa	PA	40.6158	-80.2552
Aliso Viejo	CA	33.5792	-117.7289
Alix	AR	35.422	-93.7288
Allakaket	AK	66.542	-152.583
Allamuchy	NJ	40.9314	-74.8117
Allardt	TN	36.3811	-84.8814
Alleene	AR	33.7648	-94.2622
Allegan	MI	42.5311	-85.8392
Allegany	NY	42.0906	-78.4896
Alleghany	CA	39.4667	-120.8411
Alleghenyville	PA	40.2341	-75.9776
Alleman	IA	41.8152	-93.6126
Allen	KS	38.6551	-96.1696
Allen	KY	37.6116	-82.7291
Allen	MD	38.2884	-75.6931
Allen	MI	41.958	-84.7684
Allen	NE	42.4144	-96.8432
Allen	OK	34.8776	-96.4129
Allen	SD	43.2791	-101.9265
Allen	TX	33.1097	-96.673
Allen Park	MI	42.2595	-83.2104
Allendale	CA	38.443	-121.9833
Allendale	IL	38.5276	-87.7103
Allendale	MI	42.982	-85.9441
Allendale	MO	40.4853	-94.2887
Allendale	NJ	41.0327	-74.1338
Allendale	SC	33.008	-81.3092
Allenhurst	GA	31.7799	-81.6113
Allenhurst	NJ	40.2359	-74.0024
Allenport	PA	40.0888	-79.8594
Allens Grove	WI	42.5783	-88.7668
Allenspark	CO	40.2313	-105.518
Allensville	KY	36.717	-87.0686
Allensville	PA	40.5293	-77.8112
Allensworth	CA	35.8499	-119.3892
Allenton	WI	43.4219	-88.3448
Allentown	FL	30.7705	-87.0844
Allentown	GA	32.5873	-83.2263
Allentown	NJ	40.1786	-74.5901
Allentown	PA	40.5936	-75.4784
Allenville	IL	39.5583	-88.5387
Allenville	MO	37.2218	-89.7555
Allenwood	NJ	40.1354	-74.0981
Allenwood	PA	41.1081	-76.8982
Allerton	IA	40.7083	-93.3686
Allerton	IL	39.9161	-87.9353
Allgood	AL	33.9076	-86.5161
Alliance	NC	35.1435	-76.8085
Alliance	NE	42.1026	-102.8762
Alliance	OH	40.9112	-81.1198
Alligator	MS	34.0898	-90.7226
Allison	IA	42.752	-92.7957
Allison	PA	39.9853	-79.8731
Allison	TX	35.612	-100.1115
Allison Gap	VA	36.8998	-81.7869
Allison Park	PA	40.573	-79.9603
Allisonia	VA	36.9369	-80.7188
Allouez	WI	44.4723	-88.0262
Alloway	NJ	39.5616	-75.3453
Allport	AR	34.5399	-91.7839
Allport	PA	40.9665	-78.2049
Allyn	WA	47.3868	-122.8393
Alma	AR	35.4924	-94.2139
Alma	CO	39.2861	-106.0689
Alma	GA	31.5433	-82.4756
Alma	IL	38.7229	-88.9117
Alma	KS	39.0157	-96.2871
Alma	MI	43.3803	-84.6544
Alma	MO	39.0964	-93.5478
Alma	NE	40.1036	-99.3657
Alma	NM	33.3845	-108.8944
Alma	TX	32.2762	-96.5432
Alma	WI	44.3398	-91.9185
Alma Center	WI	44.437	-90.9128
Almanor	CA	40.2145	-121.1762
Almedia	PA	41.0143	-76.3846
Almena	KS	39.8913	-99.7096
Almena	WI	45.4149	-92.0383
Almira	WA	47.7106	-118.937
Almond	NY	42.3193	-77.7386
Almond	WI	44.261	-89.4086
Almont	MI	42.9208	-83.0435
Almont	ND	46.7283	-101.5027
Almyra	AR	34.4057	-91.4108
Aloha	OR	45.492	-122.8725
Alondra Park	CA	33.8902	-118.3357
Alonzaville	VA	38.9278	-78.5509
Alpaugh	CA	35.889	-119.4858
Alpena	AR	36.2927	-93.3036
Alpena	MI	45.0745	-83.4436
Alpena	SD	44.1834	-98.3684
Alpha	IL	41.1917	-90.3805
Alpha	MI	46.044	-88.3784
Alpha	MN	43.6376	-94.8711
Alpha	NJ	40.6594	-75.1571
Alpharetta	GA	34.0709	-84.2726
Alpine	AR	34.2269	-93.3783
Alpine	AZ	33.8455	-109.1437
Alpine	CA	32.8425	-116.7559
Alpine	CO	37.6878	-106.5861
Alpine	NJ	40.9688	-73.9169
Alpine	OR	44.3303	-123.3628
Alpine	TX	30.3639	-103.6645
Alpine	UT	40.463	-111.7724
Alpine	WY	43.1604	-111.0148
Alpine Northeast	WY	43.1938	-111.0072
Alpine Northwest	WY	43.1838	-111.0356
Alsace Manor	PA	40.3972	-75.8557
Alsea	OR	44.3818	-123.5958
Alsen	ND	48.6305	-98.7043
Alsey	IL	39.5594	-90.4336
Alsip	IL	41.6703	-87.7371
Alston	GA	32.0866	-82.4802
Alta	CA	39.2157	-120.7985
Alta	IA	42.6717	-95.3045
Alta	UT	40.5824	-111.6203
Alta	WY	43.7736	-111.0313
Alta Sierra	CA	39.1262	-121.0491
Alta Vista	IA	43.1967	-92.4169
Alta Vista	KS	38.8629	-96.4888
Altadena	CA	34.1922	-118.1356
Altamahaw	NC	36.1939	-79.5066
Altamont	IL	39.0561	-88.7469
Altamont	KS	37.1854	-95.2918
Altamont	MO	39.888	-94.087
Altamont	NY	42.7053	-74.0336
Altamont	OR	42.1978	-121.7248
Altamont	PA	40.785	-76.2169
Altamont	SD	44.8408	-96.6902
Altamont	TN	35.4339	-85.7386
Altamont	UT	40.359	-110.288
Altamonte Springs	FL	28.661	-81.3947
Altavista	VA	37.1234	-79.2834
Altenburg	MO	37.6304	-89.5859
Altha	FL	30.5734	-85.1261
Altheimer	AR	34.3274	-91.8473
Altmar	NY	43.5124	-76.0056
Alto	CA	37.9056	-122.5187
Alto	GA	34.465	-83.5726
Alto	TX	31.651	-95.0708
Alto	WI	43.6676	-88.7924
Alto Bonito Heights	TX	26.3158	-98.6413
Alto Pass	IL	37.5737	-89.3195
Alton	IA	42.9877	-96.0094
Alton	IL	38.9039	-90.1512
Alton	IN	38.1201	-86.4186
Alton	KS	39.4678	-98.9486
Alton	MO	36.6908	-91.3917
Alton	NH	43.4564	-71.2223
Alton	TX	26.2878	-98.309
Alton	UT	37.4265	-112.5103
Altona	CO	40.1219	-105.2962
Altona	IL	41.1151	-90.1648
Altona	IN	41.3522	-85.1525
Altona	NY	44.8901	-73.6596
Altoona	AL	34.04	-86.3052
Altoona	FL	28.9687	-81.6481
Altoona	IA	41.6464	-93.4786
Altoona	KS	37.5245	-95.6615
Altoona	PA	40.5081	-78.4011
Altoona	WA	46.2697	-123.6212
Altoona	WI	44.8	-91.4396
Altura	MN	44.0642	-91.9436
Alturas	CA	41.4891	-120.5513
Alturas	FL	27.8421	-81.6816
Altus	AR	35.4468	-93.7644
Altus	OK	34.6571	-99.309
Alum Creek	WV	38.289	-81.8386
Alum Rock	CA	37.3694	-121.8238
Alva	FL	26.7215	-81.6243
Alva	OK	36.7896	-98.6649
Alvan (Alvin)	IL	40.307	-87.6069
Alvarado	MN	48.1929	-96.9985
Alvarado	TX	32.4061	-97.216
Alverda	PA	40.6345	-78.8584
Alvin	TX	29.4248	-95.2244
Alvo	NE	40.8723	-96.3866
Alvord	IA	43.3417	-96.3037
Alvord	TX	33.357	-97.696
Alvordton	OH	41.6636	-84.4343
Alzada	MT	45.0205	-104.4128
Ama	LA	29.9435	-90.2956
Amada Acres	TX	26.3433	-98.7393
Amado	AZ	31.6974	-111.0608
Amador	CA	38.419	-120.8233
Amador Pines	CA	38.4896	-120.5333
Amagansett	NY	40.9834	-72.1301
Amagon	AR	35.5632	-91.1094
Amalga	UT	41.8563	-111.8972
Amana	IA	41.8036	-91.8752
Amanda	OH	39.6501	-82.7417
Amanda Park	WA	47.4539	-123.9251
Amargosa	TX	27.8929	-98.1089
Amargosa Valley	NV	36.5434	-116.4839
Amarillo	TX	35.1981	-101.8331
Amasa	MI	46.2288	-88.4582
Amaya	TX	28.7139	-99.8358
Amazonia	MO	39.8894	-94.8923
Amber	OK	35.1602	-97.8821
Amberg	WI	45.5061	-87.9876
Amberley	OH	39.2035	-84.4283
Ambia	IN	40.4893	-87.5163
Ambler	AK	67.0909	-157.8871
Ambler	PA	40.1564	-75.2215
Amboy	IL	41.7159	-89.3409
Amboy	IN	40.6028	-85.9274
Amboy	MN	43.8879	-94.1583
Amboy	WA	45.9159	-122.4889
Ambridge	PA	40.5916	-80.2269
Ambridge Heights	PA	40.5928	-80.2141
Ambrose	GA	31.5951	-83.0149
Ambrose	ND	48.9559	-103.4813
Amelia	LA	29.6632	-91.1109
Amelia	OH	39.0269	-84.2181
Amelia Court House	VA	37.3359	-77.9866
Amenia	ND	47.0065	-97.2241
Amenia	NY	41.8482	-73.5556
American Canyon	CA	38.179	-122.2596
American Falls	ID	42.7828	-112.8542
American Fork	UT	40.3779	-111.7951
Americus	GA	32.0744	-84.2228
Americus	IN	40.5257	-86.7628
Americus	KS	38.5064	-96.2613
Amery	WI	45.3046	-92.3634
Ames	IA	42.0263	-93.6213
Ames	KS	39.5689	-97.451
Ames	NE	41.4485	-96.6263
Ames	NY	42.8375	-74.6017
Ames	OK	36.247	-98.1861
Ames	TX	30.0451	-94.7373
Ames Lake	WA	47.634	-121.9606
Amesbury	MA	42.8513	-70.9558
Amesti	CA	36.9595	-121.7817
Amesville	OH	39.4013	-81.9551
Amherst	CO	40.6832	-102.1726
Amherst	MA	42.3635	-72.5073
Amherst	NE	40.8384	-99.2695
Amherst	NH	42.8636	-71.6238
Amherst	OH	41.4053	-82.2317
Amherst	TX	34.012	-102.4148
Amherst	VA	37.5819	-79.052
Amherst	WI	44.4483	-89.2817
Amherst Junction	WI	44.4685	-89.3172
Amherstdale	WV	37.7826	-81.8271
Amidon	ND	46.4822	-103.3196
Amistad	TX	29.5245	-101.153
Amite	LA	30.7322	-90.5153
Amity	AR	34.2662	-93.4634
Amity	IN	39.427	-86.0039
Amity	MO	39.8683	-94.4347
Amity	OR	45.1162	-123.1997
Amity Gardens	PA	40.2694	-75.7308
Amityville	NY	40.6698	-73.4158
Ammon	ID	43.4717	-111.9603
Amo	IN	39.6889	-86.6127
Amonate	VA	37.1906	-81.6406
Amoret	MO	38.2548	-94.5873
Amorita	OK	36.924	-98.2936
Amory	MS	33.9818	-88.4826
Ampere North	NJ	40.7757	-74.1918
Amsterdam	MO	38.3495	-94.5891
Amsterdam	MT	45.7383	-111.3391
Amsterdam	NY	42.9416	-74.1906
Amsterdam	OH	40.4717	-80.9217
Anacoco	LA	31.2569	-93.3465
Anaconda-Deer Lodge County	MT	46.0947	-113.1416
Anacortes	WA	48.4887	-122.624
Anacua	TX	26.3856	-98.9192
Anadarko	OK	35.0653	-98.2445
Anaheim	CA	33.8555	-117.7587
Anahola	HI	22.1464	-159.3146
Anahuac	TX	29.7652	-94.6785
Anaktuvuk Pass	AK	68.1498	-151.6971
Anamoose	ND	47.8831	-100.2423
Anamosa	IA	42.1088	-91.2752
Anatone	WA	46.1354	-117.1325
Anawalt	WV	37.3365	-81.4406
Anchor	IL	40.5681	-88.5385
Anchor Bay	CA	38.8127	-123.5703
Anchor Point	AK	59.7474	-151.6957
Anchorage	AK	61.1743	-149.2843
Anchorage	KY	38.2698	-85.5376
Ancient Oaks	PA	40.5361	-75.5858
Andale	KS	37.7913	-97.6274
Andalusia	AL	31.3094	-86.478
Andalusia	IL	41.4359	-90.7139
Andalusia	PA	40.0683	-74.9721
Anderson	AK	64.3083	-149.1632
Anderson	AL	34.9157	-87.2743
Anderson	CA	40.4498	-122.2951
Anderson	IA	40.7983	-95.6085
Anderson	IN	40.0898	-85.6894
Anderson	MO	36.6531	-94.4441
Anderson	NJ	40.7613	-74.9256
Anderson	SC	34.5215	-82.6435
Anderson	SD	43.5194	-96.6142
Anderson	TX	30.4868	-95.9903
Anderson Creek	NC	35.2771	-78.9602
Anderson Island	WA	47.1499	-122.6817
Andersonville	GA	32.1974	-84.1456
Andersonville	IN	39.5005	-85.2859
Andersonville	OH	39.4339	-83.019
Andersonville	TN	36.197	-84.0331
Andes	NY	42.1876	-74.7803
Andover	IA	41.9801	-90.2528
Andover	IL	41.2949	-90.2907
Andover	KS	37.6872	-97.1308
Andover	MA	42.6557	-71.1422
Andover	MN	45.2524	-93.3374
Andover	NJ	40.9857	-74.7437
Andover	NY	42.157	-77.7961
Andover	OH	41.6062	-80.5684
Andover	SD	45.4102	-97.9037
Andres	IL	41.371	-87.8815
Andrew	IA	42.1532	-90.5923
Andrews	FL	29.5496	-82.8883
Andrews	IN	40.8599	-85.6021
Andrews	NC	35.199	-83.8258
Andrews	SC	33.4495	-79.566
Andrews	TX	32.3213	-102.5518
Andrews AFB	MD	38.8098	-76.8692
Anegam	AZ	32.3742	-112.035
Aneta	ND	47.6797	-97.989
Aneth	UT	37.2065	-109.1652
Angel Fire	NM	36.378	-105.2588
Angelica	NY	42.3055	-78.0206
Angelica	WI	44.675	-88.3216
Angels	CA	38.071	-120.5517
Angie	LA	30.9613	-89.8211
Angier	NC	35.5146	-78.7401
Angle Inlet	MN	49.3474	-95.0698
Angleton	TX	29.1718	-95.4293
Angola	IN	41.6411	-85.011
Angola	NY	42.6379	-79.0295
Angola on the Lake	NY	42.655	-79.0522
Angoon	AK	57.4413	-134.4784
Angostura	SD	43.3189	-103.3907
Anguilla	MS	32.9719	-90.8283
Angus	TX	31.9995	-96.4277
Angustura	NM	36.7128	-107.9172
Angwin	CA	38.5779	-122.4512
Aniak	AK	61.5788	-159.5474
Animas	NM	31.9449	-108.8065
Animas	PR	18.4457	-66.6364
Anita	IA	41.4437	-94.766
Aniwa	WI	45.01	-89.2079
Ankeny	IA	41.7302	-93.6025
Anmoore	WV	39.2563	-80.294
Ann Arbor	MI	42.2761	-83.7309
Anna	IL	37.4611	-89.2375
Anna	OH	40.3954	-84.1757
Anna	TX	33.3482	-96.5535
Anna Maria	FL	27.5298	-82.7337
Annabella	UT	38.706	-112.0586
Annada	MO	39.2623	-90.8287
Annandale	MN	45.2599	-94.1213
Annandale	NJ	40.6468	-74.8881
Annandale	VA	38.8328	-77.1962
Annapolis	IL	39.143	-87.8171
Annapolis	MD	38.9722	-76.5053
Annapolis	MO	37.3611	-90.6958
Annapolis Neck	MD	38.9366	-76.4981
Annawan	IL	41.3964	-89.8906
Annetta	TX	32.7013	-97.6694
Annetta North	TX	32.7128	-97.6424
Annetta South	TX	32.6727	-97.6166
Annex	OR	44.2342	-116.9924
Anniston	AL	33.6735	-85.8109
Anniston	MO	36.8243	-89.3267
Annona	TX	33.5818	-94.9131
Annville	KY	37.3317	-83.9628
Annville	PA	40.3325	-76.5077
Anoka	IN	40.7235	-86.2851
Anoka	MN	45.2144	-93.3916
Anoka	NE	42.946	-98.8285
Anon Raices	PR	18.1391	-66.5858
Anselmo	NE	41.6186	-99.8646
Ansley	NE	41.2873	-99.3825
Anson	ME	44.7967	-69.9002
Anson	TX	32.7545	-99.8962
Ansonia	CT	41.3442	-73.0698
Ansonia	OH	40.2132	-84.6348
Ansonville	NC	35.1042	-80.1097
Ansted	WV	38.1354	-81.1035
Antares	AZ	35.423	-113.8083
Antelope	CA	38.7153	-121.361
Antelope	MT	48.6897	-104.454
Antelope	OR	44.9113	-120.7236
Antelope	SD	43.3097	-100.6299
Antelope Hills	WY	43.0811	-106.3126
Anthem	AZ	33.8468	-112.127
Anthon	IA	42.3881	-95.8655
Anthony	KS	37.1585	-98.0428
Anthony	NM	32.0131	-106.5984
Anthony	TX	31.9867	-106.5986
Anthonyville	AR	35.0398	-90.3403
Anthoston	KY	37.7551	-87.5284
Antietam	MD	39.4151	-77.7365
Antigo	WI	45.1413	-89.1552
Antimony	UT	38.103	-111.9823
Antioch	CA	37.9783	-121.7961
Antioch	GA	32.6828	-85.0536
Antioch	IL	42.4772	-88.0671
Antioch	IN	40.2274	-86.5057
Antioch	OH	39.6611	-81.067
Antler	ND	48.9713	-101.2832
Antlers	OK	34.233	-95.6228
Antoine	AR	34.0345	-93.4214
Anton	TX	33.8107	-102.1622
Anton Chico	NM	35.1949	-105.1439
Antonito	CO	37.0762	-106.0103
Antreville	SC	34.2962	-82.5603
Antrim	NH	43.044	-71.951
Antwerp	NY	44.1995	-75.609
Antwerp	OH	41.1802	-84.7361
Antón Ruíz	PR	18.1883	-65.8079
Anvik	AK	62.6316	-160.2151
Anza	CA	33.5616	-116.6961
Anzac	NM	35.0624	-107.7414
Apache	OK	34.8942	-98.3587
Apache Creek	NM	33.8603	-108.615
Apache Junction	AZ	33.3828	-111.5405
Apalachicola	FL	29.7274	-84.994
Apalachin	NY	42.0638	-76.1568
Apex	NC	35.7246	-78.8787
Apison	TN	35.0049	-85.0097
Aplin	AR	34.9675	-92.9813
Aplington	IA	42.5819	-92.8835
Apollo	PA	40.585	-79.5647
Apollo Beach	FL	27.763	-82.4033
Apopka	FL	28.7017	-81.5318
Appalachia	VA	36.9127	-82.795
Apple Canyon Lake	IL	42.4338	-90.1597
Apple Creek	OH	40.7489	-81.8317
Apple Grove	WV	38.6666	-82.1717
Apple Mountain Lake	VA	38.9267	-78.1051
Apple River	IL	42.5023	-90.0937
Apple Valley	CA	34.5334	-117.2104
Apple Valley	MN	44.7453	-93.1994
Apple Valley	ND	46.821	-100.5995
Apple Valley	OH	40.4382	-82.349
Apple Valley	UT	37.081	-113.1034
Appleby	TX	31.717	-94.6078
Applegate	MI	43.3595	-82.6392
Appleton	AR	35.4108	-92.8753
Appleton	MN	45.1995	-96.0222
Appleton	MO	38.1911	-94.0317
Appleton	WI	44.2789	-88.3883
Applewold	PA	40.8082	-79.522
Applewood	CO	39.7475	-105.173
Appling	GA	33.571	-82.3102
Appomattox	VA	37.3587	-78.8264
Aptos	CA	36.9911	-121.8935
Aptos Hills-Larkin Valley	CA	36.9635	-121.8352
Aquadale	NC	35.2244	-80.2235
Aquasco	MD	38.5915	-76.6971
Aquebogue	NY	40.944	-72.6154
Aquia Harbour	VA	38.4592	-77.3801
Aquilla	OH	41.5465	-81.1731
Aquilla	TX	31.8539	-97.2196
Arab	AL	34.3324	-86.5012
Arabi	GA	31.8194	-83.7192
Arabi	LA	29.953	-89.9963
Aragon	GA	34.0463	-85.0567
Aragon	NM	33.8897	-108.5202
Aransas Pass	TX	27.915	-97.1032
Arapaho	OK	35.5778	-98.9593
Arapahoe	CO	38.8529	-102.1789
Arapahoe	NC	35.0215	-76.826
Arapahoe	NE	40.3051	-99.898
Arapahoe	WY	42.9926	-108.4527
Arbela	MO	40.4631	-92.0156
Arboles	CO	37.0209	-107.4217
Arbon Valley	ID	42.8876	-112.5894
Arbovale	WV	38.4354	-79.8117
Arbuckle	CA	39.0142	-122.061
Arbury Hills	IL	41.5353	-87.8461
Arbutus	MD	39.2427	-76.6921
Arbyrd	MO	36.0535	-90.2399
Arcade	GA	34.0735	-83.5281
Arcade	NY	42.5317	-78.4399
Arcadia	CA	34.1327	-118.0363
Arcadia	FL	27.2212	-81.8584
Arcadia	IA	42.0862	-95.0432
Arcadia	IN	40.1742	-86.021
Arcadia	KS	37.6412	-94.624
Arcadia	LA	32.5508	-92.9214
Arcadia	MI	44.4927	-86.2365
Arcadia	MO	37.5859	-90.6295
Arcadia	NE	41.4248	-99.1261
Arcadia	OH	41.1079	-83.5147
Arcadia	OK	35.6655	-97.3255
Arcadia	SC	34.9611	-81.9931
Arcadia	WI	44.2486	-91.4916
Arcadia Lakes	SC	34.0516	-80.9631
Arcadia University	PA	40.0915	-75.1652
Arcanum	OH	39.9923	-84.5543
Arcata	CA	40.8623	-124.075
Archbald	PA	41.5064	-75.5505
Archbold	OH	41.5165	-84.3045
Archdale	NC	35.9047	-79.9598
Archer	FL	29.5597	-82.5729
Archer	IA	43.115	-95.7442
Archer	NE	41.1666	-98.1389
Archer	TX	33.594	-98.6255
Archer Lodge	NC	35.6823	-78.3704
Archie	MO	38.4811	-94.3506
Arco	ID	43.6319	-113.301
Arco	MN	44.3847	-96.1839
Arcola	IL	39.6836	-88.3009
Arcola	IN	41.1063	-85.2911
Arcola	MO	37.5493	-93.8753
Arcola	MS	33.2705	-90.88
Arcola	TX	29.5038	-95.4696
Arcola	VA	38.9444	-77.5341
Arctic	AK	68.1654	-145.4014
Arden	DE	39.8113	-75.4885
Arden Hills	MN	45.0712	-93.1655
Arden on the Severn	MD	39.0677	-76.5965
Arden-Arcade	CA	38.6006	-121.3846
Ardencroft	DE	39.8056	-75.4862
Ardentown	DE	39.8084	-75.481
Ardmore	AL	34.9878	-86.829
Ardmore	IN	41.6924	-86.3243
Ardmore	OK	34.1965	-97.1318
Ardmore	PA	40.0032	-75.2947
Ardmore	SD	43.0192	-103.6543
Ardmore	TN	35.0044	-86.8507
Ardoch	ND	48.2054	-97.338
Ardsley	NY	41.0135	-73.8393
Arecibo	PR	18.4549	-66.7354
Aredale	IA	42.8332	-93.0054
Arena	WI	43.1636	-89.9074
Arenas Valley	NM	32.7756	-108.2031
Arendtsville	PA	39.9233	-77.2999
Arenzville	IL	39.8805	-90.3705
Argenta	IL	39.9855	-88.8197
Argenta	MT	45.2787	-112.8606
Argentine	MI	42.7903	-83.838
Argo	AL	33.691	-86.5053
Argo	IA	41.6258	-90.4341
Argonia	KS	37.2679	-97.7629
Argonne	WI	45.6582	-88.8777
Argos	IN	41.2376	-86.2532
Argusville	ND	47.0501	-96.9431
Argyle	GA	31.0732	-82.6489
Argyle	IA	40.5358	-91.5677
Argyle	IL	42.3548	-88.9392
Argyle	MN	48.3366	-96.8162
Argyle	MO	38.2954	-92.0255
Argyle	NY	43.2363	-73.4907
Argyle	TX	33.1055	-97.1775
Argyle	WI	42.7014	-89.8657
Arial	SC	34.8461	-82.6406
Arimo	ID	42.5604	-112.1729
Arion	IA	41.9478	-95.4624
Aripeka	FL	28.4293	-82.6683
Arispe	IA	40.949	-94.219
Aristes	PA	40.8144	-76.3368
Aristocrat Ranchettes	CO	40.1085	-104.7606
Ariton	AL	31.5978	-85.7131
Arivaca	AZ	31.5749	-111.2926
Arivaca Junction	AZ	31.7389	-111.0736
Arizona	AZ	32.7509	-111.6705
Arjay	KY	36.8061	-83.6421
Arkabutla	MS	34.7002	-90.1216
Arkadelphia	AR	34.1274	-93.0709
Arkansas	AR	33.6089	-91.2049
Arkansas	KS	37.0725	-97.0384
Arkansaw	WI	44.6343	-92.0211
Arkdale	WI	44.0262	-89.8861
Arkoe	MO	40.2594	-94.8279
Arkoma	OK	35.3302	-94.4483
Arkport	NY	42.3926	-77.6955
Arkwright	SC	34.915	-81.9387
Arlee	MT	47.1681	-114.0836
Arley	AL	34.0762	-87.2178
Arlington	AZ	33.3346	-112.7747
Arlington	GA	31.4368	-84.7297
Arlington	IA	42.7488	-91.671
Arlington	IL	41.4715	-89.2479
Arlington	IN	39.6411	-85.5771
Arlington	KS	37.8963	-98.1781
Arlington	KY	36.7898	-89.0132
Arlington	MA	42.4187	-71.1639
Arlington	MN	44.6083	-94.0768
Arlington	NE	41.4549	-96.3565
Arlington	NY	41.6965	-73.8989
Arlington	OH	40.8937	-83.6529
Arlington	OR	45.7253	-120.189
Arlington	SD	44.3635	-97.1338
Arlington	TN	35.2525	-89.6611
Arlington	TX	32.7007	-97.1247
Arlington	VA	38.8783	-77.1007
Arlington	VT	43.0729	-73.1461
Arlington	WA	48.1704	-122.1446
Arlington	WI	43.3351	-89.3726
Arlington	WY	41.6053	-106.1997
Arlington Heights	IL	42.0974	-87.9817
Arlington Heights	OH	39.2153	-84.4555
Arlington Heights	PA	41.0001	-75.2083
Arlington Heights	WA	48.2119	-122.063
Arma	KS	37.5428	-94.7018
Armada	MI	42.8421	-82.8811
Armagh	PA	40.4536	-79.0325
Armington	IL	40.3397	-89.3144
Armona	CA	36.3166	-119.7054
Armonk	NY	41.1335	-73.7193
Armorel	AR	35.9256	-89.798
Armour	SD	43.3193	-98.3441
Armstrong	IA	43.3944	-94.4834
Armstrong	MO	39.2692	-92.7042
Armstrong	OK	34.0528	-96.3448
Arnaudville	LA	30.4017	-91.9324
Arnegard	ND	47.8065	-103.4426
Arnett	OK	36.1345	-99.7727
Arnold	CA	38.249	-120.3493
Arnold	MD	39.0432	-76.505
Arnold	MO	38.426	-90.3693
Arnold	NE	41.4232	-100.1936
Arnold	PA	40.5789	-79.7653
Arnold Line	MS	31.3372	-89.3772
Arnolds Park	IA	43.3604	-95.1292
Arnoldsville	GA	33.915	-83.2184
Arnot	PA	41.6616	-77.1222
Aroma Park	IL	41.0818	-87.8044
Aromas	CA	36.8748	-121.6307
Arona	PA	40.2682	-79.6554
Arp	TX	32.226	-95.0525
Arpelar	OK	34.9328	-95.9517
Arpin	WI	44.5394	-90.0315
Arrey	NM	32.8472	-107.3203
Arriba	CO	39.2843	-103.274
Arrington	VA	37.6787	-78.8948
Arrow Point	MO	36.5441	-93.6224
Arrow Rock	MO	39.07	-92.9472
Arrowhead Beach	NC	36.2271	-76.7029
Arrowhead Lake	NJ	39.4751	-75.3178
Arrowhead Springs	WY	41.5082	-109.1551
Arrowsmith	IL	40.4493	-88.6321
Arroyo	PR	17.9696	-66.0599
Arroyo Colorado Estates	TX	26.1856	-97.6118
Arroyo Gardens	TX	26.2015	-97.4997
Arroyo Grande	CA	35.1241	-120.5845
Arroyo Hondo	NM	35.6103	-105.945
Arroyo Seco	NM	36.5215	-105.5861
Artas	SD	45.8872	-99.8068
Artemus	KY	36.8375	-83.84
Artesia	CA	33.8676	-118.0806
Artesia	MS	33.4167	-88.6423
Artesia	NM	32.8522	-104.4246
Artesian	SD	44.0079	-97.9237
Arthur	IA	42.3354	-95.3469
Arthur	IL	39.7145	-88.4696
Arthur	IN	38.3467	-87.2443
Arthur	ND	47.1043	-97.2184
Arthur	NE	41.5719	-101.6923
Arthurdale	WV	39.4951	-79.8175
Arthurtown	SC	33.9654	-81.0011
Artois	CA	39.6332	-122.1898
Artondale	WA	47.3036	-122.6525
Arvada	CO	39.8337	-105.1503
Arvada	WY	44.6622	-106.142
Arvin	CA	35.1944	-118.8306
Asbury	IA	42.512	-90.7799
Asbury	MO	37.2729	-94.6052
Asbury	NJ	40.6989	-75.0078
Asbury Lake	FL	30.049	-81.7876
Asbury Park	NJ	40.2229	-74.0102
Ascutney	VT	43.4083	-72.4057
Ash Flat	AR	36.2366	-91.6065
Ash Fork	AZ	35.2172	-112.4913
Ash Grove	MO	37.3185	-93.58
Asharoken	NY	40.9393	-73.3851
Ashaway	RI	41.428	-71.7862
Ashburn	GA	31.7092	-83.6524
Ashburn	MO	39.5458	-91.172
Ashburn	VA	39.0273	-77.4713
Ashby	MN	46.0955	-95.8192
Ashdown	AR	33.6745	-94.1266
Asheboro	NC	35.7184	-79.8144
Asher	OK	34.9884	-96.9254
Asherton	TX	28.4461	-99.7603
Asherville	KS	39.4075	-97.9732
Asheville	NC	35.571	-82.5527
Ashford	AL	31.1853	-85.2362
Ashford	WA	46.7549	-122.0155
Ashippun	WI	43.2182	-88.5159
Ashkum	IL	40.8783	-87.9532
Ashland	AL	33.2699	-85.8337
Ashland	CA	37.6942	-122.1159
Ashland	IL	39.8885	-90.0079
Ashland	KS	37.1867	-99.7697
Ashland	KY	38.4595	-82.6451
Ashland	LA	32.1204	-93.1125
Ashland	ME	46.6169	-68.3928
Ashland	MO	38.8125	-92.2395
Ashland	MS	34.8341	-89.1777
Ashland	MT	45.5977	-106.2975
Ashland	NE	41.0399	-96.3725
Ashland	NH	43.6959	-71.6348
Ashland	NJ	39.8762	-75.0083
Ashland	OH	40.8671	-82.3152
Ashland	OK	34.7656	-96.0709
Ashland	OR	42.1922	-122.6983
Ashland	PA	40.7811	-76.345
Ashland	TN	36.2562	-87.0327
Ashland	VA	37.7604	-77.4724
Ashland	WI	46.5818	-90.8719
Ashland Heights	SD	44.1334	-103.1237
Ashley	IL	38.3283	-89.189
Ashley	IN	41.5215	-85.0614
Ashley	MI	43.1869	-84.476
Ashley	MO	39.2533	-91.2235
Ashley	ND	46.0347	-99.3737
Ashley	OH	40.4098	-82.9517
Ashley	PA	41.2127	-75.8994
Ashley Heights	NC	35.09	-79.3739
Ashmore	IL	39.5306	-88.0201
Ashtabula	OH	41.8795	-80.7985
Ashton	IA	43.3094	-95.7908
Ashton	ID	44.0733	-111.4483
Ashton	IL	41.8684	-89.2231
Ashton	NE	41.2477	-98.7951
Ashton	SD	44.9931	-98.4991
Ashton-Sandy Spring	MD	39.1487	-76.9991
Ashville	AL	33.8352	-86.27
Ashville	OH	39.7243	-82.9575
Ashville	PA	40.56	-78.5473
Ashwaubenon	WI	44.4794	-88.0875
Ashwood	SC	34.123	-80.2968
Askewville	NC	36.1116	-76.9412
Askov	MN	46.1886	-92.7824
Asotin	WA	46.3337	-117.0398
Aspen	CO	39.1952	-106.8368
Aspen Hill	MD	39.0936	-77.082
Aspen Park	CO	39.5427	-105.2963
Aspen Springs	CA	37.5488	-118.6997
Aspermont	TX	33.1409	-100.2249
Aspers	PA	39.9787	-77.2273
Aspinwall	IA	41.9105	-95.135
Aspinwall	PA	40.4928	-79.9031
Assaria	KS	38.6802	-97.6041
Assumption	IL	39.518	-89.0477
Astatula	FL	28.7073	-81.7342
Astor	FL	29.1638	-81.5346
Astoria	IL	40.2279	-90.3565
Astoria	OR	46.1874	-123.8151
Astoria	SD	44.5577	-96.5465
Atalissa	IA	41.5717	-91.1665
Atascadero	CA	35.4857	-120.6879
Atascocita	TX	29.9779	-95.1946
Atchison	KS	39.5626	-95.1366
Atco	NJ	39.77	-74.8617
Aten	NE	42.8367	-97.4408
Atglen	PA	39.9475	-75.975
Athalia	OH	38.5091	-82.3095
Athelstan	IA	40.5727	-94.5426
Athena	OR	45.8133	-118.4926
Athens	AL	34.779	-86.9508
Athens	IL	39.9619	-89.7216
Athens	LA	32.658	-93.0277
Athens	MI	42.0874	-85.2362
Athens	NY	42.271	-73.8159
Athens	OH	39.3263	-82.1002
Athens	PA	41.9375	-76.514
Athens	TN	35.4568	-84.6045
Athens	TX	32.2026	-95.8308
Athens	WI	45.0349	-90.0792
Athens	WV	37.4207	-81.0125
Athens-Clarke County unified	GA	33.9496	-83.3701
Atherton	CA	37.4571	-122.2011
Athol	ID	47.947	-116.7078
Athol	KS	39.7662	-98.9197
Athol	MA	42.5934	-72.2302
Atka	AK	52.2115	-174.2135
Atkins	AR	35.2409	-92.9496
Atkins	IA	41.9942	-91.8587
Atkins	VA	36.867	-81.3986
Atkinson	IL	41.4132	-90.0053
Atkinson	NC	34.5275	-78.1697
Atkinson	NE	42.5309	-98.9747
Atkinson Mills	PA	40.4493	-77.8034
Atlanta	GA	33.7629	-84.4227
Atlanta	IL	40.2636	-89.2308
Atlanta	IN	40.2139	-86.027
Atlanta	KS	37.4357	-96.767
Atlanta	LA	31.8064	-92.7383
Atlanta	MI	45.0042	-84.1548
Atlanta	MO	39.8982	-92.4803
Atlanta	NE	40.3684	-99.4732
Atlanta	TX	33.1132	-94.1676
Atlantic	IA	41.393	-95.0219
Atlantic	NC	34.8813	-76.3433
Atlantic	NJ	39.3773	-74.4511
Atlantic	PA	41.5053	-80.3406
Atlantic	VA	37.9034	-75.5064
Atlantic	WY	42.5012	-108.7329
Atlantic Beach	FL	30.3396	-81.3967
Atlantic Beach	NC	34.7019	-76.7423
Atlantic Beach	NY	40.5861	-73.7251
Atlantic Beach	SC	33.8036	-78.7177
Atlantic Highlands	NJ	40.4118	-74.0198
Atlantic Mine	MI	47.1037	-88.6281
Atlantis	FL	26.5972	-80.1041
Atlas	PA	40.7974	-76.4283
Atlasburg	PA	40.3435	-80.3803
Atmautluak	AK	60.8628	-162.2803
Atmore	AL	31.1241	-87.4578
Atoka	NM	32.778	-104.3937
Atoka	OK	34.3864	-96.1311
Atoka	TN	35.4259	-89.7844
Atqasuk	AK	70.4808	-157.3255
Attalla	AL	33.9862	-86.121
Attapulgus	GA	30.7495	-84.4839
Attica	IN	40.2874	-87.2452
Attica	KS	37.2426	-98.2276
Attica	MI	43.0244	-83.161
Attica	NY	42.8639	-78.2797
Attica	OH	41.0637	-82.8871
Attleboro	MA	41.9317	-71.2945
Attu Station	AK	52.8802	173.2561
Atwater	CA	37.354	-120.5972
Atwater	MN	45.1355	-94.7769
Atwater	OH	41.0283	-81.1571
Atwood	CO	40.5505	-103.2746
Atwood	IL	39.7992	-88.4627
Atwood	KS	39.8099	-101.0419
Atwood	OK	34.9552	-96.3368
Atwood	PA	40.7515	-79.2521
Atwood	TN	35.9747	-88.6689
Au Gres	MI	44.0442	-83.6934
Au Sable	MI	44.4126	-83.339
Au Sable Forks	NY	44.4547	-73.6709
Auberry	CA	37.0887	-119.4508
Aubrey	AR	34.7198	-90.898
Aubrey	TX	33.3085	-96.9791
Auburn	AL	32.6078	-85.4947
Auburn	CA	38.8951	-121.0767
Auburn	GA	34.0152	-83.8337
Auburn	IA	42.2495	-94.8777
Auburn	IL	39.5763	-89.744
Auburn	IN	41.3676	-85.055
Auburn	KS	38.9078	-95.8156
Auburn	KY	36.8645	-86.7096
Auburn	ME	44.0845	-70.2496
Auburn	MI	43.602	-84.0751
Auburn	ND	48.5066	-97.4368
Auburn	NE	40.3894	-95.8436
Auburn	NJ	39.688	-75.3563
Auburn	NY	42.9338	-76.5672
Auburn	PA	40.5954	-76.0972
Auburn	WA	47.3038	-122.21
Auburn	WV	39.0962	-80.8562
Auburn	WY	42.7969	-111.0215
Auburn Hills	MI	42.6747	-83.2436
Auburn Lake Trails	CA	38.8862	-120.9797
Auburndale	FL	28.11	-81.7973
Auburndale	WI	44.6266	-90.0144
Auburntown	TN	35.9526	-86.0935
Aucilla	FL	30.477	-83.7604
Audubon	IA	41.718	-94.9284
Audubon	MN	46.8652	-95.9841
Audubon	NJ	39.8901	-75.0724
Audubon	PA	40.1303	-75.428
Audubon Park	KY	38.205	-85.727
Audubon Park	NJ	39.8968	-75.0888
August	CA	37.9796	-121.2625
Augusta	AR	35.2865	-91.3609
Augusta	IA	40.7618	-91.2772
Augusta	IL	40.2307	-90.9501
Augusta	KS	37.698	-96.9732
Augusta	KY	38.7726	-84.0002
Augusta	ME	44.3349	-69.7342
Augusta	MI	42.3377	-85.3525
Augusta	MO	38.5694	-90.8812
Augusta	MT	47.4893	-112.3922
Augusta	WI	44.6784	-91.1203
Augusta Springs	VA	38.103	-79.3363
Augusta-Richmond County consolidated	GA	33.3655	-82.0734
Aulander	NC	36.228	-77.1136
Aullville	MO	39.0175	-93.6779
Ault	CO	40.5892	-104.7394
Aumsville	OR	44.8462	-122.8699
Aurelia	IA	42.7131	-95.4368
Aurora	CO	39.7036	-104.7201
Aurora	IA	42.6194	-91.7295
Aurora	IL	41.7635	-88.2901
Aurora	IN	39.0698	-84.9047
Aurora	KS	39.4519	-97.5298
Aurora	MN	47.5316	-92.241
Aurora	MO	36.9674	-93.7186
Aurora	NC	35.3029	-76.7893
Aurora	NE	40.8647	-98.0081
Aurora	NY	42.7522	-76.6984
Aurora	OH	41.3068	-81.3365
Aurora	OR	45.2283	-122.7572
Aurora	SD	44.2833	-96.6829
Aurora	TX	33.0559	-97.5096
Aurora	UT	38.9201	-111.9335
Aurora	WV	39.3254	-79.5546
Aurora Center	SD	43.5272	-98.5895
Aurora Springs	MO	38.3244	-92.5824
Austell	GA	33.8198	-84.6438
Austin	AR	35.0059	-91.9896
Austin	IN	38.74	-85.8106
Austin	MN	43.6721	-92.9779
Austin	MS	34.6422	-90.4479
Austin	NV	39.4975	-117.074
Austin	PA	41.6373	-78.0903
Austin	TX	30.2986	-97.7541
Austinburg	OH	41.7692	-80.8556
Austintown	OH	41.0919	-80.7384
Austinville	VA	36.851	-80.9145
Austwell	TX	28.3911	-96.8437
Autaugaville	AL	32.4326	-86.6588
Autryville	NC	34.9965	-78.6412
Auxier	KY	37.735	-82.7676
Auxvasse	MO	39.0175	-91.8956
Ava	IL	37.8885	-89.4963
Ava	MO	36.9562	-92.666
Avalon	CA	33.3433	-118.3176
Avalon	FL	30.5362	-87.1046
Avalon	GA	34.4971	-83.1982
Avalon	MO	39.6597	-93.4393
Avalon	NJ	39.0865	-74.739
Avalon	PA	40.5012	-80.0685
Avant	OK	36.4896	-96.0463
Avard	OK	36.6974	-98.7894
Ave Maria	FL	26.3228	-81.4394
Avella	PA	40.2737	-80.4672
Avenal	CA	36.0311	-120.1162
Avenel	NJ	40.5843	-74.2716
Aventura	FL	25.9602	-80.133
Avenue B and C	AZ	32.719	-114.66
Avera	GA	33.1934	-82.5287
Averill Park	NY	42.6444	-73.5538
Avery	CA	38.2068	-120.3723
Avery	TX	33.5512	-94.7801
Avery Creek	NC	35.4651	-82.5718
Avila Beach	CA	35.1994	-120.7208
Avilla	AR	34.6948	-92.5861
Avilla	IN	41.3638	-85.2317
Avilla	MO	37.1938	-94.1298
Avimor	ID	43.7762	-116.2571
Avinger	TX	32.8969	-94.5527
Avis	PA	41.1857	-77.3165
Aviston	IL	38.626	-89.6134
Avoca	AR	36.3947	-94.0658
Avoca	IA	41.4828	-95.3373
Avoca	IN	38.9172	-86.5556
Avoca	MN	43.9488	-95.6467
Avoca	NE	40.7964	-96.1193
Avoca	NY	42.4149	-77.4248
Avoca	PA	41.3382	-75.7422
Avoca	WI	43.1877	-90.3263
Avocado Heights	CA	34.039	-117.9982
Avon	AL	31.1797	-85.2792
Avon	CO	39.6419	-106.5158
Avon	IL	40.662	-90.4353
Avon	IN	39.7607	-86.3941
Avon	MN	45.6055	-94.4477
Avon	MT	46.6287	-112.5756
Avon	NC	35.3367	-75.5121
Avon	NY	42.9128	-77.7465
Avon	OH	41.4451	-82.0051
Avon	PA	40.3426	-76.3793
Avon	SD	43.0052	-98.0593
Avon	UT	41.5353	-111.8124
Avon Lake	OH	41.4945	-82.0161
Avon Park	FL	27.5897	-81.5073
Avon-by-the-Sea	NJ	40.1914	-74.0151
Avondale	AZ	33.3132	-112.3289
Avondale	CO	38.2352	-104.3482
Avondale	LA	29.901	-90.197
Avondale	MO	39.1545	-94.5452
Avondale	PA	39.8262	-75.7813
Avondale Estates	GA	33.7687	-84.2647
Avonia	PA	42.0485	-80.2836
Avonmore	PA	40.5271	-79.4698
Avra Valley	AZ	32.4191	-111.3394
Awendaw	SC	32.9679	-79.6548
Axis	AL	30.9222	-88.0226
Axson	GA	31.2799	-82.7271
Axtell	KS	39.8713	-96.2569
Axtell	NE	40.4798	-99.1292
Ayden	NC	35.4694	-77.4166
Ayer	MA	42.5622	-71.5848
Ayers Ranch Colony	MT	47.051	-108.9452
Aynor	SC	34.0002	-79.2071
Ayr	ND	47.0411	-97.4909
Ayr	NE	40.4378	-98.4409
Ayrshire	IA	43.0396	-94.834
Azalea Park	FL	28.5473	-81.2954
Azalia	IN	39.0924	-85.8448
Azle	TX	32.8955	-97.5392
Aztec	AZ	32.8076	-113.4425
Aztec	NM	36.8159	-107.9703
Azure	MT	48.305	-109.8073
Azusa	CA	34.1385	-117.9123
Añasco	PR	18.2855	-67.1401
B and E	TX	26.3565	-98.7537
Babb	MT	48.8879	-113.4511
Babbie	AL	31.3021	-86.3194
Babbitt	MN	47.6431	-91.9283
Babcock	WI	44.3044	-90.1076
Babson Park	FL	27.8342	-81.5281
Babylon	NY	40.6937	-73.326
Bache	OK	34.8943	-95.6505
Backus	MN	46.8209	-94.5145
Bacliff	TX	29.5086	-94.9887
Baconton	GA	31.3804	-84.1592
Bad Axe	MI	43.8049	-82.9983
Baden	MD	38.6695	-76.7442
Baden	PA	40.6397	-80.2225
Badger	AK	64.8001	-147.3851
Badger	IA	42.6141	-94.1446
Badger	MN	48.7768	-96.0213
Badger	SD	44.4855	-97.2079
Badger Lee	OK	35.4737	-94.819
Badin	NC	35.4072	-80.1183
Bagdad	AZ	34.5772	-113.1768
Bagdad	FL	30.5842	-87.0449
Baggs	WY	41.0347	-107.6573
Bagley	IA	41.8464	-94.4303
Bagley	MN	47.5244	-95.4028
Bagley	WI	42.9013	-91.0954
Bagnell	MO	38.2314	-92.6041
Bagtown	MD	39.583	-77.6139
Baidland	PA	40.1887	-79.955
Bailey	NC	35.7806	-78.1129
Bailey	TX	33.4336	-96.1651
Bailey Lakes	OH	40.9496	-82.3593
Bailey's Crossroads	VA	38.8483	-77.132
Bailey's Prairie	TX	29.1478	-95.4998
Baileys Harbor	WI	45.0671	-87.1355
Baileyton	AL	34.2609	-86.6088
Baileyton	TN	36.3243	-82.836
Baileyville	IL	42.1983	-89.5945
Baileyville	KS	39.8501	-96.1927
Baileyville	PA	40.7121	-77.9961
Bainbridge	GA	30.9062	-84.5727
Bainbridge	IN	39.7614	-86.8113
Bainbridge	NY	42.3018	-75.4798
Bainbridge	OH	41.3843	-81.3485
Bainbridge	PA	40.0898	-76.6551
Bainbridge Island	WA	47.6425	-122.5078
Bainville	MT	48.144	-104.2211
Baird	TX	32.3961	-99.396
Bairdford	PA	40.6279	-79.8813
Bairdstown	OH	41.1712	-83.6073
Bairoa La Veinticinco	PR	18.2636	-66.0215
Bairoil	WY	42.2372	-107.561
Baiting Hollow	NY	40.9628	-72.7443
Bajadero	PR	18.4204	-66.672
Bajandas	PR	18.1601	-65.7831
Baker	CA	35.2769	-116.0717
Baker	LA	30.5832	-91.1582
Baker	MN	46.7105	-96.5579
Baker	MO	36.7735	-89.7614
Baker	MT	46.3643	-104.2743
Baker	NV	39.0187	-114.121
Baker	OK	36.8704	-101.0177
Baker	OR	44.7749	-117.832
Bakerhill	AL	31.7769	-85.2954
Bakersfield	CA	35.3532	-119.0379
Bakersfield	MO	36.5267	-92.148
Bakersfield	VT	44.782	-72.8033
Bakersfield Country Club	CA	35.3899	-118.9409
Bakerstown	PA	40.6538	-79.9395
Bakersville	MD	39.5148	-77.757
Bakersville	NC	36.0153	-82.1582
Bal Harbour	FL	25.8933	-80.1232
Bala	KS	39.3108	-96.9504
Bala Cynwyd	PA	40.0116	-75.2279
Balaton	MN	44.2329	-95.8711
Balch Springs	TX	32.7139	-96.6181
Balcones Heights	TX	29.4902	-98.5491
Bald Eagle	PA	40.7195	-78.1872
Bald Head Island	NC	33.8663	-77.9809
Bald Knob	AR	35.3125	-91.5713
Baldwin	FL	30.3078	-81.9737
Baldwin	GA	34.4978	-83.5426
Baldwin	IA	42.0731	-90.8386
Baldwin	IL	38.1838	-89.8452
Baldwin	KS	38.7775	-95.1875
Baldwin	LA	29.8413	-91.5549
Baldwin	MI	43.8976	-85.8572
Baldwin	NY	40.6501	-73.6077
Baldwin	PA	40.3806	-79.9452
Baldwin	WI	44.9544	-92.3715
Baldwin Park	CA	34.0828	-117.9713
Baldwin Park	MO	38.7927	-94.2489
Baldwinsville	NY	43.1597	-76.3385
Baldwinville	MA	42.6048	-72.0788
Baldwyn	MS	34.5055	-88.6428
Balfour	NC	35.3526	-82.4887
Balfour	ND	47.9509	-100.5343
Ball	LA	31.4187	-92.4084
Ball Club	MN	47.3311	-93.9461
Ball Ground	GA	34.3391	-84.3681
Ball Pond	CT	41.4617	-73.5268
Ballantine	MT	45.9511	-108.1428
Ballard	CA	34.6399	-120.111
Ballard	UT	40.2949	-109.9494
Ballenger Creek	MD	39.3811	-77.4202
Ballico	CA	37.4519	-120.7037
Ballinger	TX	31.7391	-99.9554
Ballou	OK	36.1421	-95.1998
Ballplay	AL	34.023	-85.8015
Ballston Spa	NY	43.0056	-73.8545
Balltown	IA	42.6372	-90.8698
Ballville	OH	41.3233	-83.1345
Ballwin	MO	38.5951	-90.55
Bally	PA	40.4004	-75.5876
Balm	FL	27.753	-82.2895
Balmorhea	TX	30.9824	-103.745
Balmville	NY	41.5279	-74.0246
Balsam Lake	WI	45.462	-92.4471
Balta	ND	48.1662	-100.0366
Baltic	CT	41.6097	-72.0819
Baltic	OH	40.4436	-81.701
Baltic	SD	43.7601	-96.7369
Baltimore	MD	39.3	-76.6105
Baltimore	OH	39.846	-82.6046
Baltimore Highlands	MD	39.2359	-76.6374
Bamberg	SC	33.3001	-81.0312
Bancroft	IA	43.2928	-94.2176
Bancroft	ID	42.7202	-111.883
Bancroft	KY	38.2864	-85.6104
Bancroft	MI	42.8766	-84.0658
Bancroft	NE	42.0104	-96.5735
Bancroft	SD	44.4894	-97.7505
Bancroft	WI	44.3086	-89.5062
Bancroft	WV	38.5107	-81.8414
Bandana	KY	37.1449	-88.9421
Bandera	TX	29.7251	-99.0743
Bandon	OR	43.1147	-124.4155
Baneberry	TN	36.0464	-83.2782
Bangor	CA	39.3761	-121.4117
Bangor	ME	44.8296	-68.7888
Bangor	MI	42.3124	-86.1134
Bangor	PA	40.868	-75.2085
Bangor	WI	43.8937	-90.9934
Bangor Base	WA	47.7223	-122.7141
Bangs	TX	31.7161	-99.1303
Banks	AL	31.8133	-85.8364
Banks	AR	33.5758	-92.2671
Banks	ID	44.0722	-116.1317
Banks	OR	45.6149	-123.1071
Banks Lake South	WA	47.6301	-119.2744
Banks Springs	LA	32.0764	-92.0851
Bankston	IA	42.5076	-90.9613
Banner	IL	40.5126	-89.9156
Banner Elk	NC	36.1587	-81.8676
Banner Hill	TN	36.1223	-82.4203
Banning	CA	33.9459	-116.899
Bannock	OH	40.1017	-80.9773
Bannockburn	IL	42.1922	-87.8698
Banquete	TX	27.8	-97.7961
Bantam	CT	41.7247	-73.2423
Bantry	ND	48.4943	-100.6147
Bar Harbor	ME	44.3813	-68.2111
Bar Nunn	WY	42.922	-106.3474
Baraboo	WI	43.4694	-89.7373
Barada	NE	40.2185	-95.5778
Baraga	MI	46.7753	-88.5012
Barahona	PR	18.3522	-66.4443
Barataria	LA	29.714	-90.1215
Barbecue	NC	35.3252	-79.0379
Barbee	IN	41.2923	-85.7181
Barber	OK	35.7521	-94.8484
Barberton	OH	41.0069	-81.6044
Barberton	WA	45.7136	-122.6114
Barbourmeade	KY	38.2986	-85.6009
Barboursville	VA	38.1699	-78.2836
Barboursville	WV	38.4064	-82.2953
Barbourville	KY	36.8657	-83.8832
Barceloneta	PR	18.453	-66.5381
Barclay	MD	39.1465	-75.8644
Barclay	NJ	39.9012	-75.0008
Bard College	NY	42.0228	-73.9094
Bardmoor	FL	27.8561	-82.7532
Bardolph	IL	40.4959	-90.5631
Bardonia	NY	41.114	-73.9793
Bardstown	KY	37.8177	-85.4553
Bardwell	KY	36.8754	-89.0089
Bardwell	TX	32.2671	-96.6955
Bargaintown	NJ	39.3681	-74.5908
Bargersville	IN	39.5426	-86.2032
Baring	MO	40.2448	-92.2059
Baring	WA	47.7686	-121.482
Bark Ranch	CO	40.1178	-105.4407
Barker	NY	43.3283	-78.5535
Barker Heights	NC	35.3084	-82.4412
Barker Ten Mile	NC	34.6825	-78.9888
Barkeyville	PA	41.1966	-79.9826
Barksdale	TX	29.7329	-100.0328
Barling	AR	35.3313	-94.2752
Barlow	KY	37.0508	-89.045
Barlow	OR	45.2524	-122.7223
Barnard	KS	39.1892	-98.0443
Barnard	MO	40.1754	-94.8232
Barnardsville	NC	35.7819	-82.4555
Barnegat	NJ	39.7539	-74.2217
Barnegat Light	NJ	39.7513	-74.1068
Barnes	IA	41.507	-92.4695
Barnes	KS	39.7116	-96.8734
Barnes Lake	MI	43.1828	-83.3033
Barnesdale	OR	45.6487	-123.8543
Barneston	NE	40.049	-96.5736
Barnesville	GA	33.0487	-84.1493
Barnesville	MD	39.2239	-77.3761
Barnesville	MN	46.6503	-96.4165
Barnesville	OH	39.9901	-81.1725
Barnet	VT	44.2955	-72.0498
Barnett	MO	38.3774	-92.6746
Barneveld	NY	43.2745	-75.1877
Barneveld	WI	43.0117	-89.8968
Barney	ND	46.2658	-96.9988
Barney's Junction	WA	48.6204	-118.129
Barnhart	MO	38.3366	-90.4031
Barnhill	OH	40.4498	-81.3679
Barnsdall	OK	36.5609	-96.1558
Barnstable	MA	41.6615	-70.357
Barnum	IA	42.5062	-94.3657
Barnum	MN	46.5054	-92.6884
Barnum Island	NY	40.6049	-73.6431
Barnwell	SC	33.2416	-81.3661
Baroda	MI	41.954	-86.488
Baron	OK	35.9355	-94.6021
Barrackville	WV	39.5017	-80.1698
Barranquitas	PR	18.1848	-66.3102
Barre	MA	42.423	-72.1064
Barre	VT	44.1991	-72.508
Barrelville	MD	39.7027	-78.8425
Barrera	TX	26.3927	-98.8985
Barrett	MN	45.9132	-95.9047
Barrett	TX	29.8654	-95.0525
Barrington	IL	42.1515	-88.1285
Barrington	NJ	39.8689	-75.0514
Barrington Hills	IL	42.1386	-88.203
Barron	WI	45.4022	-91.8444
Barronett	WI	45.6362	-91.9937
Barrville	PA	40.6682	-77.6822
Barry	IL	39.6983	-91.0399
Barry	MN	45.5582	-96.5604
Barry	TX	32.1004	-96.6405
Barryton	MI	43.7514	-85.1446
Barrytown	NY	42.0001	-73.926
Barryville	NY	41.4813	-74.9168
Barstow	CA	34.867	-117.043
Barstow	IL	41.5159	-90.3567
Barstow	TX	31.4615	-103.3955
Barstow	WA	48.7783	-118.1329
Bartelso	IL	38.5382	-89.4615
Bartlesville	OK	36.7377	-95.9485
Bartlett	IA	40.8853	-95.7947
Bartlett	IL	41.9606	-88.1777
Bartlett	KS	37.0549	-95.2116
Bartlett	NE	41.8839	-98.5526
Bartlett	NH	44.0738	-71.2826
Bartlett	TN	35.2342	-89.8203
Bartlett	TX	30.7949	-97.4323
Bartley	NE	40.2511	-100.3104
Bartley	WV	37.3347	-81.7339
Bartolo	PR	18.362	-65.8414
Barton	MD	39.5323	-79.0168
Barton	ND	48.5088	-100.1738
Barton	NM	35.0653	-106.2569
Barton	VT	44.748	-72.1786
Barton Creek	TX	30.2832	-97.8696
Barton Hills	MI	42.3167	-83.7561
Bartonsville	MD	39.3888	-77.353
Bartonville	IL	40.642	-89.6598
Bartonville	TX	33.0847	-97.1492
Bartow	FL	27.8868	-81.8218
Bartow	GA	32.8812	-82.4723
Bartow	WV	38.5422	-79.7858
Barview	OR	43.3479	-124.3065
Barwick	GA	30.8937	-83.7388
Basalt	CO	39.3686	-107.0488
Basalt	ID	43.3144	-112.165
Basco	IL	40.3278	-91.1995
Bascom	FL	30.9278	-85.1181
Bascom	OH	41.129	-83.2869
Basehor	KS	39.1353	-94.929
Basile	LA	30.4855	-92.601
Basin	MT	46.2835	-112.2871
Basin	WA	46.589	-119.1566
Basin	WY	44.3806	-108.0471
Baskerville	VA	36.6844	-78.2732
Baskin	LA	32.2591	-91.7473
Basking Ridge	NJ	40.7065	-74.5576
Bass Lake	CA	37.3273	-119.5653
Bass Lake	IN	41.223	-86.5959
Bass Lake	OH	41.5558	-81.2259
Bassett	AR	35.5356	-90.1294
Bassett	IA	43.0616	-92.5153
Bassett	KS	37.9072	-95.4057
Bassett	NE	42.5825	-99.5366
Bassett	VA	36.7615	-79.9866
Bassfield	MS	31.496	-89.7449
Bastian	VA	37.1535	-81.1525
Bastrop	LA	32.7749	-91.9078
Bastrop	TX	30.1111	-97.3182
Basye	VA	38.8094	-78.7695
Batavia	AR	36.2479	-93.2158
Batavia	IA	40.995	-92.1673
Batavia	IL	41.8477	-88.311
Batavia	MT	48.1774	-114.4072
Batavia	NY	42.9986	-78.1808
Batavia	OH	39.0753	-84.1761
Batavia	WI	43.5923	-88.0484
Batchtown	IL	39.0332	-90.6534
Bates	MO	39.0039	-94.0634
Batesburg-Leesville	SC	33.9133	-81.5281
Batesland	SD	43.1271	-102.1019
Batesville	AR	35.7686	-91.6227
Batesville	IN	39.2977	-85.2135
Batesville	MS	34.321	-89.9249
Batesville	OH	39.9147	-81.2835
Batesville	TX	28.9524	-99.6293
Bath	IL	40.19	-90.1424
Bath	ME	43.9325	-69.8472
Bath	MI	42.819	-84.4544
Bath	NC	35.4712	-76.8111
Bath	NY	42.3361	-77.3169
Bath	PA	40.7292	-75.3906
Bath	SD	45.4692	-98.3236
Bath (Berkeley Springs)	WV	39.6247	-78.2275
Bath Corner	SD	45.4627	-98.3329
Bathgate	ND	48.8804	-97.4739
Baton Rouge	LA	30.4404	-91.1332
Battle Creek	IA	42.317	-95.6
Battle Creek	MI	42.2992	-85.2293
Battle Creek	NE	41.9981	-97.5995
Battle Ground	IN	40.5075	-86.8527
Battle Ground	WA	45.7768	-122.541
Battle Lake	MN	46.2849	-95.7187
Battle Mountain	NV	40.6284	-116.9486
Battlefield	MO	37.1193	-93.3683
Battlement Mesa	CO	39.4528	-108.0039
Baudette	MN	48.7123	-94.5918
Baumstown	PA	40.2773	-75.8119
Bauxite	AR	34.5577	-92.5021
Bavaria	KS	38.7954	-97.7547
Bawcomville	LA	32.4687	-92.1737
Baxley	GA	31.7648	-82.3493
Baxter	IA	41.8252	-93.1525
Baxter	MN	46.3439	-94.276
Baxter	SC	35.0272	-80.9779
Baxter	TN	36.1537	-85.6349
Baxter	WV	39.5408	-80.1442
Baxter Estates	NY	40.8338	-73.6948
Baxter Springs	KS	37.02	-94.735
Baxterville	MS	31.0915	-89.5867
Bay	AR	35.7461	-90.5521
Bay	MI	43.5901	-83.8884
Bay	OH	41.4878	-81.9289
Bay	OR	45.5211	-123.8861
Bay	TX	28.9835	-95.9599
Bay	WI	44.5893	-92.4535
Bay Center	WA	46.6208	-123.9532
Bay Harbor Islands	FL	25.888	-80.1336
Bay Head	NJ	40.0703	-74.0482
Bay Hill	FL	28.4624	-81.5148
Bay Lake	FL	28.3892	-81.5784
Bay Minette	AL	30.8944	-87.7913
Bay Park	NY	40.6318	-73.6685
Bay Pines	FL	27.8163	-82.7777
Bay Point	CA	38.0323	-121.9622
Bay Port	MI	43.8371	-83.3689
Bay Shore	MI	45.3608	-85.1115
Bay Shore	NY	40.7294	-73.2501
Bay Springs	MS	31.978	-89.2796
Bay St. Louis	MS	30.3234	-89.3588
Bay View	MI	45.3858	-84.9292
Bay View	OH	41.4693	-82.8242
Bay View	WA	48.487	-122.4626
Bay View Gardens	IL	40.8138	-89.528
Bayamón	PR	18.3801	-66.1633
Bayard	IA	41.8521	-94.5586
Bayard	NE	41.7572	-103.323
Bayard	NM	32.7582	-108.1338
Bayard	WV	39.2711	-79.3662
Bayboro	NC	35.1493	-76.7694
Bayfield	CO	37.2341	-107.5952
Bayfield	WI	46.8161	-90.8248
Bayfront	WI	46.6235	-90.7896
Baylis	IL	39.7295	-90.9094
Bayonet Point	FL	28.3265	-82.6834
Bayonne	NJ	40.6625	-74.1102
Bayou Blue	LA	29.6325	-90.669
Bayou Cane	LA	29.6244	-90.751
Bayou Corne	LA	30.0159	-91.153
Bayou Country Club	LA	29.7796	-90.7893
Bayou Gauche	LA	29.8069	-90.4222
Bayou Goula	LA	30.217	-91.1809
Bayou L'Ourse	LA	29.7174	-91.0606
Bayou La Batre	AL	30.4076	-88.2633
Bayou Vista	LA	29.6906	-91.267
Bayou Vista	TX	29.3256	-94.9392
Bayport	FL	28.5431	-82.644
Bayport	MN	45.0148	-92.7789
Bayport	NY	40.746	-73.0564
Bayshore	NC	34.2887	-77.8038
Bayshore	OR	44.4408	-124.081
Bayshore Gardens	FL	27.433	-82.5781
Bayside	TX	28.096	-97.2109
Bayside	VA	37.7548	-75.7129
Bayside	WI	43.1826	-87.9017
Bayside Gardens	OR	45.7143	-123.9165
Baytown	TX	29.7648	-94.9675
Bayview	CA	40.7654	-124.1786
Bayview	NC	35.4418	-76.7934
Bayview	TX	26.1334	-97.3976
Bayville	NY	40.9073	-73.5612
Baywood	NY	40.7534	-73.2899
Baywood	VA	36.6219	-81.0085
Baywood Park	CA	37.5292	-122.3416
Bazile Mills	NE	42.5124	-97.9083
Bazine	KS	38.4461	-99.693
Beach	ND	46.9187	-104.0054
Beach	OH	40.6531	-81.5796
Beach	TX	29.7389	-94.8465
Beach Haven	NJ	39.576	-74.2518
Beach Haven West	NJ	39.6716	-74.2349
Beach Park	IL	42.4423	-87.8754
Beachwood	NJ	39.9284	-74.2022
Beachwood	OH	41.4763	-81.5032
Beacon	IA	41.2761	-92.681
Beacon	NY	41.5032	-73.9647
Beacon Hill	WA	46.1712	-122.9207
Beacon Square	FL	28.2112	-82.7508
Beacon View	NE	41.0712	-96.3265
Beaconsfield	IA	40.8072	-94.0508
Beal	MI	43.6672	-84.908
Beale AFB	CA	39.1081	-121.3512
Bealeton	VA	38.583	-77.7788
Beallsville	OH	39.8489	-81.0354
Beallsville	PA	40.0619	-80.0302
Beaman	IA	42.2201	-92.8216
Bean Station	TN	36.3384	-83.2852
Bear	DE	39.6189	-75.6808
Bear Creek	AK	60.2081	-149.3698
Bear Creek	AL	34.2555	-87.7134
Bear Creek	CA	37.2966	-120.4177
Bear Creek	FL	27.7581	-82.7288
Bear Creek	PA	41.186	-75.754
Bear Creek	TX	30.1824	-97.9401
Bear Creek	WI	44.5313	-88.7275
Bear Creek Ranch	TX	32.5595	-96.7643
Bear Dance	MT	47.9019	-114.0273
Bear Flat	AZ	34.2913	-111.0674
Bear Grass	NC	35.7664	-77.1289
Bear Lake	IN	41.326	-85.5141
Bear Lake	MI	44.7175	-84.9437
Bear Lake	PA	41.9934	-79.5013
Bear River	UT	41.6124	-112.1249
Bear River	WY	41.3859	-111.027
Bear Rocks	PA	40.1275	-79.4636
Bear Valley	CA	38.4723	-120.0518
Bear Valley Springs	CA	35.1784	-118.6696
Bearcreek	MT	45.1606	-109.1574
Bearden	AR	33.7277	-92.6187
Bearden	OK	35.3643	-96.3886
Beards Fork	WV	38.065	-81.2277
Beardsley	MN	45.5578	-96.7145
Beardstown	IL	40.0101	-90.4311
Beasley	TX	29.4949	-95.9157
Beason	IL	40.1428	-89.1928
Beatrice	AL	31.7333	-87.209
Beatrice	NE	40.2733	-96.746
Beattie	KS	39.8624	-96.4178
Beatty	NV	36.9962	-116.7235
Beatty	OR	42.4419	-121.2716
Beattystown	NJ	40.8206	-74.856
Beattyville	KY	37.5868	-83.7069
Beaufort	NC	34.7227	-76.6512
Beaufort	SC	32.4581	-80.7225
Beaulieu	MN	47.3352	-95.8165
Beaumont	CA	33.8767	-116.953
Beaumont	KS	37.656	-96.5318
Beaumont	MS	31.1675	-88.9284
Beaumont	TX	30.0849	-94.1453
Beauregard	MS	31.7178	-90.3887
Beaux Arts	WA	47.5853	-122.2036
Beauxart Gardens	TX	29.9595	-94.0356
Beaver	AK	66.3847	-147.2878
Beaver	AR	36.474	-93.7773
Beaver	IA	42.0383	-94.14
Beaver	KS	38.6455	-98.6737
Beaver	NE	40.1382	-99.8284
Beaver	OH	39.035	-82.8257
Beaver	OK	36.8151	-100.5235
Beaver	OR	45.279	-123.8246
Beaver	PA	40.6935	-80.3076
Beaver	UT	38.2759	-112.6381
Beaver	WV	37.7329	-81.1572
Beaver Bay	MN	47.2562	-91.3062
Beaver Creek	MD	39.5815	-77.6513
Beaver Creek	MN	43.6124	-96.3624
Beaver Creek	MT	48.5437	-109.8069
Beaver Creek	TX	30.4523	-96.5602
Beaver Crossing	NE	40.7779	-97.2825
Beaver Dam	AZ	36.907	-113.9362
Beaver Dam	IN	41.0955	-85.973
Beaver Dam	KY	37.4038	-86.8736
Beaver Dam	WI	43.4681	-88.8309
Beaver Dam Lake	NY	41.439	-74.1259
Beaver Falls	PA	40.7594	-80.3226
Beaver Lake	NE	40.9213	-95.8855
Beaver Marsh	OR	43.1364	-121.8042
Beaver Meadows	PA	40.9299	-75.9131
Beaver Springs	PA	40.7448	-77.2162
Beaver Valley	AZ	34.3429	-111.2999
Beavercreek	OH	39.7332	-84.0596
Beavercreek	OR	45.281	-122.5085
Beaverdale	IA	40.8486	-91.2023
Beaverdale	PA	40.326	-78.698
Beaverdam	NV	37.6898	-114.449
Beaverdam	OH	40.8325	-83.9734
Beaverton	AL	33.9354	-88.0218
Beaverton	MI	43.8807	-84.4877
Beaverton	OR	45.4778	-122.8169
Beavertown	PA	40.7497	-77.171
Beaverville	IL	40.9537	-87.654
Becenti	NM	35.8123	-108.1709
Bechtelsville	PA	40.3702	-75.6308
Beckemeyer	IL	38.6058	-89.4323
Becker	MN	45.3865	-93.8873
Beckett	NJ	39.7531	-75.3595
Beckett Ridge	OH	39.3448	-84.438
Beckley	WV	37.7731	-81.1616
Beckville	TX	32.2436	-94.4561
Beckwourth	CA	39.8439	-120.414
Beclabito	NM	36.8335	-109.0038
Bedford	IA	40.6712	-94.7243
Bedford	IN	38.8602	-86.4895
Bedford	KY	38.5962	-85.3171
Bedford	NY	41.1869	-73.6574
Bedford	OH	41.3921	-81.5347
Bedford	PA	40.0151	-78.503
Bedford	TX	32.8458	-97.1351
Bedford	VA	37.3363	-79.5177
Bedford	WY	42.8947	-110.9286
Bedford Heights	OH	41.4041	-81.5023
Bedford Hills	NY	41.2406	-73.6881
Bedford Park	IL	41.7678	-87.7726
Bedias	TX	30.7816	-95.9446
Bedminster	NJ	40.6743	-74.6605
Bee	NE	41.0064	-97.0583
Bee	OK	34.1246	-96.5688
Bee Branch	AR	35.4626	-92.401
Bee Cave	TX	30.3077	-97.9626
Bee Ridge	FL	27.2843	-82.4731
Beebe	AR	35.0724	-91.9011
Beech Bluff	TN	35.6046	-88.6292
Beech Bottom	WV	40.2233	-80.6579
Beech Creek	PA	41.0727	-77.5804
Beech Grove	IN	39.7157	-86.087
Beech Grove	KY	37.6213	-87.3873
Beech Island	SC	33.4286	-81.8903
Beech Mountain	NC	36.2104	-81.887
Beech Mountain Lakes	PA	41.0438	-75.9318
Beecher	IL	41.35	-87.6173
Beecher	MI	43.0905	-83.7045
Beecher Falls	VT	45.0096	-71.4879
Beechmont	KY	37.1693	-87.0391
Beechwood	KY	38.2567	-85.6296
Beechwood	MI	42.799	-86.1218
Beechwood	MS	32.3367	-90.8087
Beechwood Trails	OH	40.0296	-82.6566
Beedeville	AR	35.4292	-91.1107
Beemer	NE	41.9298	-96.8091
Beersheba Springs	TN	35.459	-85.6688
Beesleys Point	NJ	39.2772	-74.6349
Beeville	TX	28.4052	-97.7489
Beggs	OK	35.7414	-96.0665
Beirne	AR	33.8882	-93.2062
Bejou	MN	47.4429	-95.9727
Bel Air	MD	39.5349	-76.3463
Bel Air North	MD	39.5534	-76.3729
Bel Air South	MD	39.5081	-76.3094
Bel Aire	KS	37.7759	-97.2466
Bel-Nor	MO	38.6981	-90.3178
Bel-Ridge	MO	38.7128	-90.3285
Belcher	LA	32.7522	-93.8372
Belchertown	MA	42.2719	-72.4028
Belcourt	ND	48.8425	-99.7442
Belden	CA	40.0068	-121.2482
Belden	NE	42.4117	-97.2074
Belding	MI	43.0965	-85.233
Belen	NM	34.7666	-106.8085
Belfair	WA	47.4468	-122.8528
Belfast	ME	44.4259	-69.0264
Belfast	NY	42.3413	-78.1185
Belfast	PA	40.7821	-75.2743
Belfield	ND	46.8868	-103.1955
Belfonte	OK	35.5429	-94.5512
Belford	NJ	40.4279	-74.0787
Belfry	KY	37.6194	-82.2684
Belfry	MT	45.1372	-108.9981
Belgium	IL	40.0608	-87.6328
Belgium	WI	43.5018	-87.8476
Belgrade	MN	45.4506	-94.9998
Belgrade	MT	45.7787	-111.1771
Belgrade	NE	41.471	-98.0678
Belgreen	AL	34.4745	-87.8617
Belhaven	NC	35.543	-76.6231
Belington	WV	39.0151	-79.9409
Belk	AL	33.6516	-87.9286
Belknap	IL	37.3226	-88.9397
Belknap	MT	47.6473	-115.4221
Bell	CA	33.9797	-118.1792
Bell	FL	29.7568	-82.862
Bell	MO	37.024	-89.8193
Bell	OK	35.7297	-94.5679
Bell Acres	PA	40.5898	-80.1738
Bell Arthur	NC	35.5912	-77.5127
Bell Buckle	TN	35.5908	-86.3538
Bell Canyon	CA	34.2081	-118.6876
Bell Center	WI	43.2919	-90.8255
Bell Gardens	CA	33.9644	-118.1544
Bell Hill	WA	48.0549	-123.087
Bella Villa	MO	38.5436	-90.2854
Bella Vista	AR	36.4666	-94.2663
Bella Vista	CA	40.6512	-122.2564
Bellair-Meadowbrook Terrace	FL	30.1793	-81.7344
Bellaire	MI	44.9699	-85.205
Bellaire	OH	40.0165	-80.7473
Bellaire	TX	29.704	-95.4609
Bellamy	AL	32.4637	-88.1315
Bellbrook	OH	39.6384	-84.0854
Belle	MO	38.2851	-91.7215
Belle	WV	38.2354	-81.5367
Belle Center	OH	40.509	-83.7453
Belle Chasse	LA	29.8587	-90.0033
Belle Fontaine	AL	30.4895	-88.1059
Belle Fourche	SD	44.6638	-103.8591
Belle Glade	FL	26.6922	-80.6656
Belle Haven	VA	38.7773	-77.0574
Belle Isle	FL	28.4649	-81.3513
Belle Mead	NJ	40.4686	-74.657
Belle Meade	TN	36.0994	-86.8563
Belle Plaine	IA	41.8956	-92.2757
Belle Plaine	KS	37.3934	-97.2795
Belle Plaine	MN	44.6198	-93.7646
Belle Prairie	IL	38.2235	-88.5557
Belle Rive	IL	38.2317	-88.7405
Belle Rose	LA	30.0422	-91.0497
Belle Terre	NY	40.9607	-73.0673
Belle Valley	OH	39.7888	-81.5565
Belle Vernon	PA	40.1235	-79.862
Belleair	FL	27.936	-82.8128
Belleair Beach	FL	27.9312	-82.8366
Belleair Bluffs	FL	27.9196	-82.8197
Belleair Shore	FL	27.9173	-82.8453
Bellechester	MN	44.371	-92.5113
Bellefontaine	OH	40.3628	-83.763
Bellefontaine Neighbors	MO	38.7528	-90.228
Bellefonte	AR	36.1999	-93.047
Bellefonte	DE	39.7669	-75.4982
Bellefonte	KY	38.4987	-82.6903
Bellefonte	PA	40.9142	-77.7682
Bellemeade	KY	38.251	-85.591
Bellemont	AZ	35.2425	-111.8138
Belleplain	NJ	39.2578	-74.8749
Bellerive Acres	MO	38.7122	-90.3121
Bellerose	NY	40.7243	-73.7167
Bellerose Terrace	NY	40.7221	-73.7252
Belleview	FL	29.0606	-82.0559
Belleview	KY	38.9813	-84.8268
Belleville	AR	35.0915	-93.4458
Belleville	IL	38.516	-89.9898
Belleville	IN	39.6697	-86.4794
Belleville	KS	39.8243	-97.6339
Belleville	MI	42.2019	-83.4828
Belleville	NY	43.793	-76.1152
Belleville	PA	40.6066	-77.7198
Belleville	WI	42.864	-89.5396
Bellevue	IA	42.2627	-90.4315
Bellevue	ID	43.469	-114.2551
Bellevue	IL	40.6876	-89.6732
Bellevue	KY	39.1012	-84.4775
Bellevue	MI	42.4443	-85.0187
Bellevue	NE	41.1633	-95.9033
Bellevue	OH	41.2741	-82.8399
Bellevue	PA	40.4939	-80.0553
Bellevue	TX	33.6335	-98.0163
Bellevue	WA	47.5978	-122.1565
Bellevue	WI	44.4608	-87.9559
Bellewood	KY	38.2608	-85.6594
Bellflower	CA	33.8878	-118.1273
Bellflower	IL	40.3406	-88.5256
Bellflower	MO	39.0039	-91.3517
Bellfountain	OR	44.3654	-123.3559
Bellingham	MA	42.094	-71.4786
Bellingham	MN	45.1364	-96.2841
Bellingham	WA	48.7534	-122.4702
Bellmawr	NJ	39.8664	-75.0947
Bellmead	TX	31.6015	-97.089
Bellmont	IL	38.383	-87.9106
Bellmore	NY	40.6602	-73.5266
Bellows Falls	VT	43.1346	-72.4591
Bellport	NY	40.751	-72.9413
Bells	TN	35.7197	-89.0854
Bells	TX	33.6165	-96.4127
Bellview	FL	30.4648	-87.3093
Bellville	GA	32.155	-81.9782
Bellville	OH	40.6177	-82.5131
Bellville	TX	29.9466	-96.2588
Bellwood	IL	41.8829	-87.8762
Bellwood	NE	41.3419	-97.2399
Bellwood	PA	40.6007	-78.3333
Bellwood	VA	37.406	-77.4363
Belmar	NE	41.3055	-101.9346
Belmar	NJ	40.1797	-74.0244
Belmond	IA	42.8464	-93.6084
Belmont	CA	37.5144	-122.2945
Belmont	LA	31.7182	-93.5082
Belmont	MA	42.3953	-71.1803
Belmont	MS	34.505	-88.2083
Belmont	NC	35.2213	-81.0411
Belmont	NH	43.44	-71.4789
Belmont	NY	42.2201	-78.0308
Belmont	OH	40.028	-81.0409
Belmont	PA	40.2813	-78.8846
Belmont	VA	39.0656	-77.4985
Belmont	WI	42.7377	-90.3343
Belmont	WV	39.378	-81.2638
Belmont Estates	VA	38.4464	-78.9228
Belmore	OH	41.1548	-83.9417
Beloit	KS	39.4647	-98.1083
Beloit	OH	40.9197	-80.9978
Beloit	WI	42.5235	-89.0177
Belpre	KS	37.9507	-99.0998
Belpre	OH	39.2805	-81.5923
Belsano	PA	40.5198	-78.8711
Belspring	VA	37.1954	-80.6124
Belt	MT	47.3872	-110.9277
Belterra	TX	30.1885	-97.9845
Belton	MO	38.8187	-94.5296
Belton	SC	34.5238	-82.4927
Belton	TX	31.0523	-97.4795
Beltrami	MN	47.5425	-96.5271
Beltsville	MD	39.0399	-76.9204
Beluga	AK	61.1909	-151.1842
Belva	WV	38.2337	-81.1878
Belvedere	CA	37.8736	-122.471
Belvedere	SC	33.5393	-81.9336
Belvedere Park	GA	33.7489	-84.2598
Belvidere	IL	42.2654	-88.8878
Belvidere	NE	40.2547	-97.5574
Belvidere	NJ	40.8298	-75.0733
Belvidere	SD	43.8322	-101.2711
Belvidere	TN	35.1281	-86.1881
Belview	MN	44.6065	-95.3287
Belview	VA	37.1668	-80.5097
Belville	NC	34.2167	-77.9988
Belvoir	NC	35.7111	-77.4699
Belvue	KS	39.2163	-96.179
Belwood	NC	35.4843	-81.5274
Belzoni	MS	33.1805	-90.4863
Bement	IL	39.923	-88.5724
Bemidji	MN	47.487	-94.8827
Bemiss	GA	30.933	-83.2219
Bemus Point	NY	42.1632	-79.3895
Ben Arnold	TX	30.9512	-96.9643
Ben Avon	PA	40.5052	-80.0821
Ben Avon	SC	34.9346	-81.8754
Ben Avon Heights	PA	40.5125	-80.0731
Ben Bolt	TX	27.6659	-98.0966
Ben Lomond	AR	33.8291	-94.1233
Ben Lomond	CA	37.0782	-122.0881
Ben Wheeler	TX	32.4465	-95.7019
Bena	MN	47.341	-94.2064
Benavides	TX	27.5969	-98.4138
Benbow	CA	40.0603	-123.7654
Benbrook	TX	32.6783	-97.4636
Bend	CA	40.2551	-122.2109
Bend	OR	44.0567	-121.308
Bendena	KS	39.7435	-95.1811
Bendersville	PA	39.9813	-77.2493
Bendon	MI	44.6371	-85.8479
Benedict	KS	37.6269	-95.7435
Benedict	MD	38.5115	-76.6797
Benedict	ND	47.8301	-101.0843
Benedict	NE	41.0063	-97.6071
Benham	KY	36.9642	-82.9518
Benicia	CA	38.0727	-122.1552
Benjamin	TX	33.5836	-99.7929
Benjamin	UT	40.0969	-111.729
Benjamin Perez	TX	26.406	-98.8997
Benkelman	NE	40.0468	-101.5402
Benld	IL	39.093	-89.8023
Benndale	MS	30.8687	-88.8054
Bennet	NE	40.6817	-96.5039
Bennett	CO	39.7417	-104.4287
Bennett	IA	41.7398	-90.9736
Bennett	NC	35.5753	-79.5346
Bennett Springs	MO	37.7337	-92.8563
Bennett Springs	NV	37.7141	-114.4667
Bennetts Switch	IN	40.5872	-86.1099
Bennettsville	SC	34.6282	-79.686
Bennington	ID	42.3823	-111.321
Bennington	KS	39.0331	-97.5932
Bennington	NE	41.3676	-96.1617
Bennington	NH	43.0035	-71.9207
Bennington	OK	34.0054	-96.0384
Bennington	VT	42.8712	-73.1802
Benns Church	VA	36.9369	-76.5847
Benoit	MS	33.6516	-91.0087
Bensenville	IL	41.958	-87.9438
Bensley	VA	37.4475	-77.4456
Benson	AZ	31.9145	-110.3286
Benson	IL	40.8507	-89.1211
Benson	MN	45.3152	-95.6054
Benson	NC	35.3871	-78.5409
Benson	PA	40.2027	-78.9293
Benson	UT	41.7529	-111.9259
Benson	VT	43.7101	-73.303
Bensville	MD	38.613	-77.0047
Bent	NM	33.1425	-105.8724
Bent Creek	NC	35.5111	-82.617
Bent Tree Harbor	MO	38.2466	-93.4899
Bentley	IA	41.3755	-95.6225
Bentley	IL	40.3437	-91.1123
Bentley	KS	37.8868	-97.5147
Bentley	OK	34.2174	-96.0797
Bentleyville	OH	41.4133	-81.4134
Bentleyville	PA	40.1178	-80.0044
Benton	AL	32.3079	-86.8175
Benton	AR	34.5774	-92.5726
Benton	CA	37.8224	-118.4877
Benton	IA	40.7043	-94.3599
Benton	IL	38.0132	-88.9173
Benton	IN	41.5098	-85.7662
Benton	KS	37.7881	-97.1078
Benton	KY	36.848	-88.3616
Benton	LA	32.6896	-93.7401
Benton	MO	37.0993	-89.5605
Benton	MS	32.8216	-90.2617
Benton	PA	41.1957	-76.3843
Benton	TN	35.1749	-84.6517
Benton	WA	46.2637	-119.479
Benton	WI	42.57	-90.3834
Benton Harbor	MI	42.1135	-86.4472
Benton Heights	MI	42.1222	-86.4151
Benton Park	CA	35.3464	-119.0298
Benton Ridge	OH	41.0043	-83.792
Bentonia	MS	32.6436	-90.3692
Bentonville	AR	36.3527	-94.2312
Bentonville	OH	38.7455	-83.6103
Benwood	WV	40.0046	-80.7306
Benzonia	MI	44.6161	-86.0989
Benítez	PR	18.2725	-65.8788
Berea	KY	37.5893	-84.2945
Berea	NE	42.2123	-102.983
Berea	OH	41.3705	-81.8618
Berea	SC	34.8785	-82.4662
Beresford	SD	43.0796	-96.7802
Bergen	ND	48.0037	-100.7199
Bergen	NY	43.0826	-77.9425
Bergenfield	NJ	40.9223	-73.998
Berger	MO	38.667	-91.3411
Bergholz	OH	40.5208	-80.8851
Bergland	MI	46.5912	-89.5749
Bergman	AR	36.3128	-93.0112
Bergoo	WV	38.4829	-80.2977
Berino	NM	32.069	-106.6221
Berkeley	CA	37.8657	-122.2987
Berkeley	IL	41.8891	-87.9115
Berkeley	MO	38.7463	-90.3362
Berkeley Lake	GA	33.9814	-84.1856
Berkey	OH	41.7084	-83.8383
Berkley	CO	39.8066	-105.0288
Berkley	IA	41.9465	-94.1136
Berkley	MI	42.4986	-83.1853
Berkshire Lakes	FL	26.1616	-81.7285
Berlin	AL	34.185	-86.749
Berlin	GA	31.0681	-83.6233
Berlin	IL	39.7569	-89.9024
Berlin	MD	38.3315	-75.2154
Berlin	ND	46.3784	-98.4884
Berlin	NH	44.4843	-71.2771
Berlin	NJ	39.7921	-74.937
Berlin	OH	40.553	-81.8022
Berlin	PA	39.9215	-78.9509
Berlin	WI	43.9697	-88.95
Berlin Heights	OH	41.3227	-82.4876
Bermuda Dunes	CA	33.7435	-116.2873
Bermuda Run	NC	36.0043	-80.4291
Bern	KS	39.9614	-95.9711
Bernalillo	NM	35.3124	-106.5541
Bernard	IA	42.3132	-90.8317
Bernardsville	NJ	40.7304	-74.5926
Berne	IN	40.6573	-84.9555
Bernice	LA	32.8277	-92.6585
Bernice	OK	36.6234	-94.9135
Bernie	MO	36.6717	-89.9707
Bernville	PA	40.4338	-76.1112
Berrien Springs	MI	41.9473	-86.3402
Berry	AL	33.6667	-87.6093
Berry	KY	38.5184	-84.3817
Berry College	GA	34.291	-85.1878
Berry Creek	CA	39.6318	-121.4056
Berry Hill	TN	36.1196	-86.7675
Berrydale	FL	30.897	-87.034
Berrysburg	PA	40.6029	-76.8101
Berryville	AR	36.371	-93.5704
Berryville	TX	32.0892	-95.4698
Berryville	VA	39.1477	-77.9802
Bertha	MN	46.2671	-95.0618
Berthold	ND	48.3141	-101.759
Berthoud	CO	40.2847	-104.9655
Bertram	IA	41.9517	-91.5378
Bertram	TX	30.7447	-98.0665
Bertrand	MO	36.9077	-89.4526
Bertrand	NE	40.5263	-99.6324
Bertsch-Oceanview	CA	41.7517	-124.1702
Berwick	LA	29.7005	-91.2352
Berwick	ME	43.27	-70.8624
Berwick	PA	41.055	-76.251
Berwind	WV	37.2604	-81.6558
Berwyn	IL	41.8433	-87.7909
Berwyn	NE	41.3509	-99.5006
Berwyn	PA	40.0388	-75.4421
Berwyn Heights	MD	38.9929	-76.9135
Beryl Junction	UT	37.701	-113.6535
Bessemer	AL	33.3709	-86.9715
Bessemer	MI	46.4776	-90.0498
Bessemer	NC	35.2843	-81.2829
Bessemer	PA	40.9772	-80.4887
Bessemer Bend	WY	42.7561	-106.5175
Bessie	OK	35.3854	-98.9892
Betances	PR	18.0296	-67.1335
Bethalto	IL	38.9017	-90.0448
Bethania	NC	36.1798	-80.3349
Bethany	IL	39.6442	-88.7409
Bethany	IN	39.5338	-86.3788
Bethany	MO	40.2682	-94.0298
Bethany	OK	35.5072	-97.6417
Bethany	OR	45.5613	-122.8369
Bethany	PA	41.6144	-75.2885
Bethany	WV	40.2048	-80.5609
Bethany Beach	DE	38.5376	-75.0643
Bethel	AK	60.7939	-161.7961
Bethel	CT	41.3603	-73.4139
Bethel	DE	38.571	-75.6195
Bethel	IN	39.1514	-85.9252
Bethel	ME	44.4038	-70.7864
Bethel	MN	45.4044	-93.2749
Bethel	MO	39.8778	-92.0227
Bethel	NC	35.8072	-77.3762
Bethel	OH	38.9629	-84.0846
Bethel	PA	40.4765	-76.288
Bethel	VT	43.8297	-72.6345
Bethel	WA	47.4874	-122.6175
Bethel Acres	OK	35.3114	-97.0451
Bethel Island	CA	38.0281	-121.6299
Bethel Manor	VA	37.0974	-76.4246
Bethel Park	PA	40.3238	-80.0364
Bethel Springs	TN	35.2341	-88.6131
Bethesda	AR	35.7871	-91.7927
Bethesda	MD	38.9873	-77.1186
Bethesda	OH	40.0166	-81.0726
Bethlehem	CT	41.644	-73.2028
Bethlehem	GA	33.9379	-83.71
Bethlehem	MS	34.5773	-89.3289
Bethlehem	NC	35.8175	-81.3008
Bethlehem	NH	44.2787	-71.689
Bethlehem	PA	40.6264	-75.3679
Bethlehem	WV	40.0444	-80.6881
Bethpage	NY	40.7495	-73.4855
Bethpage	TN	36.4843	-86.3085
Bethune	CO	39.3038	-102.4234
Bethune	SC	34.4142	-80.3487
Betsy Layne	KY	37.552	-82.6247
Bettendorf	IA	41.5668	-90.4769
Betterton	MD	39.3671	-76.0725
Bettles	AK	66.9069	-151.538
Bettsville	OH	41.2441	-83.2339
Between	GA	33.8177	-83.8011
Beulah	MI	44.6273	-86.0998
Beulah	MS	33.7905	-90.9801
Beulah	ND	47.2668	-101.7707
Beulah	WY	44.546	-104.0828
Beulah Beach	OH	41.3919	-82.4429
Beulah Valley	CO	38.0727	-104.9817
Beulaville	NC	34.9228	-77.7713
Beurys Lake	PA	40.7178	-76.3799
Beverly	IL	39.7946	-90.99
Beverly	KS	39.0138	-97.9755
Beverly	MA	42.5567	-70.845
Beverly	NJ	40.0648	-74.9219
Beverly	OH	39.55	-81.6358
Beverly	WA	46.8348	-119.9303
Beverly	WV	38.8441	-79.8718
Beverly Beach	FL	29.5158	-81.1469
Beverly Hills	CA	34.0792	-118.4024
Beverly Hills	FL	28.9175	-82.4541
Beverly Hills	MI	42.5225	-83.2403
Beverly Hills	MO	38.6979	-90.2901
Beverly Hills	TX	31.5223	-97.1563
Beverly Shores	IN	41.6911	-86.9788
Bevier	MO	39.7514	-92.5639
Bevil Oaks	TX	30.1507	-94.2709
Bevington	IA	41.3599	-93.7842
Bexley	OH	39.9654	-82.9345
Beyerville	AZ	31.392	-110.8749
Bibo	NM	35.1725	-107.407
Bickleton	WA	46.0056	-120.308
Bicknell	IN	38.7743	-87.3078
Bicknell	UT	38.3407	-111.5442
Biddeford	ME	43.4387	-70.3929
Biddle	MT	45.1051	-105.3115
Bidwell	OH	38.9209	-82.2854
Bieber	CA	41.1385	-121.117
Biehle	MO	37.6065	-89.8377
Bienville	LA	32.3632	-92.9748
Bier	MD	39.5551	-78.8711
Big Arm	MT	47.7936	-114.27
Big Bass Lake	PA	41.2497	-75.4797
Big Bay	MI	46.8173	-87.708
Big Bear	CA	34.2541	-116.7964
Big Bear Lake	CA	34.2429	-116.8939
Big Beaver	PA	40.8226	-80.3577
Big Bend	CA	41.0116	-121.9304
Big Bend	WI	42.8839	-88.2036
Big Bow	KS	37.5609	-101.5574
Big Cabin	OK	36.5423	-95.222
Big Chimney	WV	38.4152	-81.5318
Big Clifty	KY	37.545	-86.151
Big Coppitt Key	FL	24.5802	-81.6522
Big Creek	CA	37.2036	-119.2485
Big Creek	MS	33.8464	-89.4159
Big Creek	WV	38.0054	-82.0361
Big Delta	AK	64.157	-145.7409
Big Falls	MN	48.1796	-93.8092
Big Falls	WI	44.6156	-89.0202
Big Flat	AR	36.0034	-92.4102
Big Flats	NY	42.1636	-76.9087
Big Foot Prairie	IL	42.4915	-88.6007
Big Foot Prairie	WI	42.4955	-88.6017
Big Horn	WY	44.6791	-106.9971
Big Island	VA	37.5334	-79.3632
Big Lagoon	CA	41.1594	-124.1297
Big Lake	AK	61.5155	-149.9755
Big Lake	IN	41.2688	-85.4983
Big Lake	MN	45.3424	-93.743
Big Lake	MO	40.0727	-95.3504
Big Lake	TX	31.1941	-101.4534
Big Lake	WA	48.3958	-122.2432
Big Pine	CA	37.1655	-118.2963
Big Pine Key	FL	24.6851	-81.3625
Big Piney	WY	42.5402	-110.1193
Big Point	MS	30.5906	-88.4846
Big Pool	MD	39.6251	-78.0162
Big Rapids	MI	43.6997	-85.4813
Big River	CA	34.1398	-114.3621
Big Rock	IA	41.7691	-90.8265
Big Rock	IL	41.7668	-88.5264
Big Rock	TN	36.5766	-87.7579
Big Rock	VA	37.3526	-82.1873
Big Run	PA	40.9707	-78.8774
Big Sandy	MT	48.1786	-110.1133
Big Sandy	TN	36.2327	-88.0851
Big Sandy	TX	32.5857	-95.1125
Big Sandy	WV	37.4611	-81.7059
Big Sky	MT	45.2564	-111.332
Big Sky Colony	MT	48.8392	-112.7685
Big Spring	MD	39.6259	-77.9396
Big Spring	MO	38.7949	-91.4829
Big Spring	TX	32.2383	-101.4857
Big Springs	NE	41.0609	-102.0745
Big Stone	SD	45.3087	-96.4726
Big Stone Colony	MT	47.4001	-111.2092
Big Stone Gap	VA	36.8627	-82.7761
Big Stone Gap East	VA	36.8793	-82.7433
Big Thicket Lake Estates	TX	30.4877	-94.7676
Big Timber	MT	45.8348	-109.9483
Big Water	UT	37.0729	-111.6608
Big Wells	TX	28.5699	-99.5702
Bigelow	AR	34.9978	-92.6312
Bigelow	MN	43.5053	-95.6892
Bigelow	MO	40.1098	-95.2894
Bigelow Corners	CT	41.465	-73.5082
Bigfoot	TX	29.0623	-98.8534
Bigfork	MN	47.7469	-93.6533
Bigfork	MT	48.0841	-114.0546
Biggers	AR	36.3314	-90.8007
Biggersville	MS	34.8367	-88.5639
Biggs	CA	39.4102	-121.7133
Biggs Junction	OR	45.664	-120.8392
Biggsville	IL	40.8536	-90.8622
Bigler	PA	40.9875	-78.3093
Biglerville	PA	39.9295	-77.2468
Bijou Hills	SD	43.5285	-99.1439
Billings	MO	37.0641	-93.5556
Billings	MT	45.7885	-108.5525
Billings	OK	36.5376	-97.4417
Billingsley	AL	32.6647	-86.7067
Billington Heights	NY	42.785	-78.6266
Billtown	IN	39.5101	-87.1873
Biloxi	MS	30.4267	-88.9358
Biltmore	TN	36.3687	-82.2211
Biltmore Forest	NC	35.5349	-82.5379
Binford	ND	47.5604	-98.3456
Bingen	WA	45.7131	-121.4718
Binger	OK	35.3105	-98.3431
Bingham	IL	39.1122	-89.2137
Bingham	ME	45.0581	-69.8731
Bingham Farms	MI	42.5176	-83.278
Bingham Lake	MN	43.9092	-95.0447
Binghamton	NY	42.1013	-75.9094
Binghamton University	NY	42.0891	-75.9685
Biola	CA	36.7999	-120.021
Bippus	IN	40.9445	-85.6246
Birch Bay	WA	48.9234	-122.7453
Birch Creek	AK	66.2683	-145.8766
Birch Creek Colony	MT	48.2465	-112.4696
Birch Hill	WI	46.5208	-90.5555
Birch River	WV	38.4955	-80.7526
Birch Run	MI	43.2507	-83.7917
Birch Tree	MO	36.9967	-91.4917
Birchwood	MN	45.06	-92.978
Birchwood	WI	45.6577	-91.5506
Birchwood Lakes	PA	41.2509	-74.9107
Bird	KS	39.7495	-101.5328
Bird Island	MN	44.765	-94.8942
Bird-in-Hand	PA	40.0367	-76.1895
Birdsboro	PA	40.2623	-75.8101
Birdseye	IN	38.3127	-86.6985
Birdsong	AR	35.4612	-90.2598
Birmingham	AL	33.5272	-86.797
Birmingham	IA	40.8785	-91.9479
Birmingham	MI	42.5448	-83.2166
Birmingham	MO	39.1676	-94.4501
Birmingham	OH	41.3302	-82.3617
Birmingham	PA	40.6472	-78.1957
Birnamwood	WI	44.9319	-89.2095
Birney	MT	45.4155	-106.4934
Biron	WI	44.4284	-89.7658
Bisbee	AZ	31.398	-109.9318
Bisbee	ND	48.6272	-99.3788
Biscay	MN	44.8263	-94.2741
Biscayne Park	FL	25.8817	-80.1811
Biscoe	NC	35.3589	-79.7797
Bishop	CA	37.3664	-118.3958
Bishop	GA	33.8187	-83.4382
Bishop	TX	27.5853	-97.7974
Bishop Hill	IL	41.1998	-90.1175
Bishop Hills	TX	35.2614	-101.9519
Bishopville	MD	38.4386	-75.2095
Bishopville	SC	34.2201	-80.2474
Bismarck	AR	34.3218	-93.1781
Bismarck	IL	40.2594	-87.6113
Bismarck	MO	37.7673	-90.6225
Bismarck	ND	46.8146	-100.7701
Bison	KS	38.5199	-99.1979
Bison	OK	36.1959	-97.8979
Bison	SD	45.5236	-102.4677
Bithlo	FL	28.5819	-81.0921
Bitter Springs	AZ	36.6117	-111.6475
Bivalve	MD	38.3062	-75.8806
Bivins	TX	33.0189	-94.192
Biwabik	MN	47.5403	-92.3422
Bixby	OK	35.9456	-95.8783
Bixby	TX	26.1441	-97.854
Black	AL	31.0098	-85.7444
Black Butte Ranch	OR	44.3642	-121.6686
Black Canyon	AZ	34.0714	-112.1224
Black Creek	NC	35.6368	-77.9326
Black Creek	WI	44.4745	-88.4502
Black Diamond	FL	28.9067	-82.4946
Black Diamond	WA	47.3147	-122.0177
Black Eagle	MT	47.5277	-111.26
Black Earth	WI	43.1346	-89.7474
Black Forest	CO	39.0636	-104.6796
Black Hammock	FL	28.706	-81.1773
Black Hat	NM	35.6311	-108.9641
Black Hawk	CO	39.8017	-105.4933
Black Jack	MO	38.799	-90.2634
Black Lick	PA	40.4691	-79.1881
Black Mountain	NC	35.615	-82.3279
Black Oak	AR	35.8365	-90.3676
Black Point-Green Point	CA	38.1107	-122.5191
Black River	NY	44.0095	-75.7965
Black River Falls	WI	44.2985	-90.8428
Black Rock	AR	36.1062	-91.1075
Black Rock	NM	35.0809	-108.7982
Black Sands	HI	19.4136	-154.9588
Black Springs	AR	34.456	-93.7131
Blackburn	MO	39.1048	-93.486
Blackburn	OK	36.3733	-96.5966
Blackduck	MN	47.7209	-94.5455
Blackey	KY	37.1372	-82.9856
Blackfoot	ID	43.1946	-112.3468
Blackfoot	MT	48.5771	-112.8733
Blackgum	OK	35.612	-94.9921
Blackhawk	CA	37.8096	-121.9132
Blackhawk	SD	44.1514	-103.334
Blacklake	CA	35.0497	-120.5386
Blacklick Estates	OH	39.9046	-82.8664
Blacksburg	SC	35.1221	-81.5181
Blacksburg	VA	37.2313	-80.4267
Blackshear	GA	31.2908	-82.2529
Blackstone	VA	37.0818	-78.0028
Blacksville	WV	39.7156	-80.2147
Blacktail	ND	48.4321	-103.7397
Blackville	SC	33.3478	-81.2949
Blackwater	AZ	33.0396	-111.5799
Blackwater	MO	38.9792	-92.992
Blackwell	OK	36.8013	-97.3009
Blackwell	TX	32.0851	-100.3194
Blackwells Mills	NJ	40.4807	-74.5983
Blackwood	NJ	39.7992	-75.0638
Bladen	NE	40.3234	-98.5959
Bladenboro	NC	34.5409	-78.7947
Bladensburg	MD	38.9424	-76.9259
Bladensburg	OH	40.2853	-82.2836
Blades	DE	38.6352	-75.6025
Blain	PA	40.3365	-77.5124
Blaine	KY	38.0252	-82.8432
Blaine	ME	46.499	-67.8688
Blaine	MN	45.1705	-93.2061
Blaine	OH	40.072	-80.8086
Blaine	TN	36.1447	-83.6955
Blaine	WA	48.9872	-122.7488
Blaine Hill	PA	40.2741	-79.8745
Blair	NE	41.5416	-96.1353
Blair	OK	34.7802	-99.3334
Blair	WI	44.3271	-91.2994
Blairs	VA	36.6993	-79.3789
Blairsburg	IA	42.4784	-93.6428
Blairsden	CA	39.7752	-120.6108
Blairstown	IA	41.906	-92.0822
Blairstown	MO	38.5579	-93.9578
Blairstown	NJ	40.9873	-74.9547
Blairsville	GA	34.8757	-83.9547
Blairsville	IL	37.8105	-89.1238
Blairsville	IN	38.0795	-87.7631
Blairsville	PA	40.4325	-79.2599
Blakely	GA	31.3809	-84.9271
Blakely	PA	41.4859	-75.6013
Blakesburg	IA	40.962	-92.6347
Blakeslee	OH	41.5242	-84.7308
Blanca	CO	37.4393	-105.5135
Blanchard	IA	40.5803	-95.2212
Blanchard	ID	48.011	-116.9952
Blanchard	LA	32.6027	-93.8831
Blanchard	MO	40.5749	-95.211
Blanchard	ND	47.3431	-97.2231
Blanchard	OK	35.1523	-97.6652
Blanchard	PA	41.067	-77.6059
Blanchardville	WI	42.8104	-89.8606
Blanche	TN	35.0437	-86.7533
Blanchester	OH	39.295	-83.973
Blanco	NM	36.7618	-107.7702
Blanco	OK	34.7508	-95.7736
Blanco	TX	30.0986	-98.4171
Bland	MO	38.3004	-91.6331
Bland	VA	37.0995	-81.1158
Blandburg	PA	40.6837	-78.4158
Blandford	MA	42.175	-72.9239
Blanding	UT	37.6231	-109.513
Blandinsville	IL	40.554	-90.8683
Blandon	PA	40.4451	-75.8795
Blandville	KY	36.946	-88.9636
Blanford	IN	39.6681	-87.5206
Blanket	TX	31.8244	-98.7897
Blasdell	NY	42.7965	-78.8324
Blauvelt	NY	41.0682	-73.9549
Blawenburg	NJ	40.4026	-74.6986
Blawnox	PA	40.4933	-79.8593
Bledsoe	TX	33.6181	-103.0182
Blencoe	IA	41.9303	-96.0821
Blende	CO	38.2498	-104.5687
Blenheim	SC	34.5098	-79.6525
Blennerhassett	WV	39.2565	-81.6309
Blessing	TX	28.8749	-96.2168
Blevins	AR	33.8713	-93.5782
Bliss	ID	42.9243	-114.9475
Bliss	NY	42.5801	-78.2538
Bliss Corner	MA	41.6051	-70.9424
Blissfield	MI	41.831	-83.8642
Blocher	IN	38.7206	-85.6552
Blockton	IA	40.6169	-94.4778
Blodgett	MO	37.004	-89.5281
Blodgett	OR	44.597	-123.521
Blodgett Landing	NH	43.3756	-72.0392
Blodgett Mills	NY	42.5665	-76.1329
Blomkest	MN	44.9428	-95.0235
Bloomburg	TX	33.1378	-94.0591
Bloomdale	OH	41.1711	-83.5536
Bloomer	WI	45.1028	-91.4915
Bloomfield	CA	38.3221	-122.8345
Bloomfield	IA	40.7491	-92.417
Bloomfield	IL	40.0172	-91.3049
Bloomfield	IN	39.0261	-86.9374
Bloomfield	KY	37.9136	-85.3156
Bloomfield	MO	36.8876	-89.9298
Bloomfield	MT	47.4122	-104.9188
Bloomfield	NE	42.5984	-97.6481
Bloomfield	NM	36.7433	-107.9739
Bloomfield	NY	42.8991	-77.4241
Bloomfield	PA	40.4189	-77.189
Bloomfield	WI	42.549	-88.3518
Bloomfield Hills	MI	42.5814	-83.2464
Blooming Glen	PA	40.3681	-75.2405
Blooming Grove	IN	39.5089	-85.0686
Blooming Grove	TX	32.0924	-96.7173
Blooming Prairie	MN	43.8685	-93.0557
Blooming Valley	PA	41.677	-80.0309
Bloomingburg	NY	41.5519	-74.4438
Bloomingburg	OH	39.6079	-83.3953
Bloomingdale	FL	27.8767	-82.2614
Bloomingdale	GA	32.125	-81.3084
Bloomingdale	IL	41.9515	-88.0891
Bloomingdale	IN	39.8306	-87.2502
Bloomingdale	MI	42.3864	-85.9652
Bloomingdale	NJ	41.0355	-74.3356
Bloomingdale	OH	40.3422	-80.8179
Bloomingdale	TN	36.5823	-82.5068
Bloomington	CA	34.0601	-117.4012
Bloomington	ID	42.191	-111.4028
Bloomington	IL	40.4758	-88.9699
Bloomington	IN	39.1637	-86.5243
Bloomington	MD	39.4813	-79.0785
Bloomington	MN	44.8297	-93.3152
Bloomington	NE	40.0938	-99.0384
Bloomington	TX	28.6504	-96.9022
Bloomington	WI	42.8931	-90.9265
Bloomingville	OH	41.3576	-82.7309
Bloomsburg	PA	41.0027	-76.4566
Bloomsbury	NJ	40.6569	-75.0762
Bloomsdale	MO	38.0144	-90.2204
Bloomville	NY	42.3344	-74.8228
Bloomville	OH	41.0514	-83.0137
Blossburg	PA	41.6795	-77.069
Blossom	TX	33.6633	-95.3837
Blountstown	FL	30.4428	-85.0454
Blountsville	AL	34.0758	-86.5839
Blountsville	IN	40.0603	-85.2398
Blountville	TN	36.533	-82.3289
Blowing Rock	NC	36.1292	-81.6663
Bloxom	VA	37.8292	-75.6214
Blucksberg Mountain	SD	44.3593	-103.4538
Blue	OK	33.9899	-96.2304
Blue Ash	OH	39.2461	-84.3868
Blue Ball	PA	40.1113	-76.0551
Blue Bell	PA	40.1474	-75.2687
Blue Berry Hill	TX	28.3855	-97.7921
Blue Clay Farms	NC	34.2987	-77.8913
Blue Diamond	NV	36.0399	-115.4128
Blue Earth	MN	43.641	-94.1003
Blue Eye	AR	36.4967	-93.3977
Blue Eye	MO	36.5193	-93.3771
Blue Grass	IA	41.5102	-90.7669
Blue Hill	ME	44.3987	-68.581
Blue Hill	NE	40.3331	-98.4484
Blue Hills	CT	41.8134	-72.6954
Blue Island	IL	41.6576	-87.6811
Blue Jay	OH	39.2385	-84.744
Blue Knob	PA	40.3529	-78.5532
Blue Lake	CA	40.881	-123.9949
Blue Mound	IL	39.7006	-89.1185
Blue Mound	KS	38.0894	-95.0099
Blue Mound	TX	32.8543	-97.3384
Blue Mounds	WI	43.0178	-89.8269
Blue Mountain	AR	35.1318	-93.7167
Blue Mountain	MS	34.6739	-89.0262
Blue Point	NY	40.7516	-73.035
Blue Rapids	KS	39.6784	-96.6589
Blue Ridge	AL	32.4989	-86.1824
Blue Ridge	AZ	34.6407	-111.1074
Blue Ridge	GA	34.8665	-84.3219
Blue Ridge	IN	39.5212	-85.6379
Blue Ridge	TX	33.298	-96.3981
Blue Ridge	VA	37.3798	-79.8222
Blue Ridge Manor	KY	38.2434	-85.5647
Blue Ridge Shores	VA	38.1071	-78.0227
Blue Ridge Summit	PA	39.7256	-77.4688
Blue River	CO	39.4485	-106.0368
Blue River	WI	43.1844	-90.5718
Blue Sky	CO	40.3001	-103.8055
Blue Springs	AL	31.6635	-85.5035
Blue Springs	MO	39.012	-94.2676
Blue Springs	MS	34.3928	-88.8833
Blue Springs	NE	40.1372	-96.6628
Blue Summit	MO	39.0869	-94.4807
Blue Valley	CO	39.6997	-105.4921
Bluebell	UT	40.3514	-110.2238
Bluefield	VA	37.2352	-81.2747
Bluefield	WV	37.2628	-81.2113
Bluejacket	OK	36.8004	-95.074
Bluetown	TX	26.0696	-97.8183
Bluewater	AZ	34.1704	-114.2629
Bluewater	CA	34.1754	-114.265
Bluewater	NM	35.3243	-108.206
Bluewell	WV	37.3148	-81.2557
Bluff	AR	33.7351	-93.1246
Bluff	KS	37.0761	-97.8747
Bluff	TN	36.4595	-82.2779
Bluff	UT	37.2903	-109.5961
Bluff Dale	TX	32.3497	-98.0249
Bluffdale	UT	40.4746	-111.9403
Bluffs	IL	39.7493	-90.5353
Bluffton	GA	31.5198	-84.8691
Bluffton	IN	40.7435	-85.1721
Bluffton	MN	46.4694	-95.2339
Bluffton	OH	40.892	-83.8878
Bluffton	SC	32.2144	-80.9295
Bluffview	WI	43.3625	-89.7737
Bluford	IL	38.3261	-88.7348
Blum	TX	32.142	-97.3971
Blumengard Colony	SD	45.2415	-99.17
Blunt	SD	44.5159	-99.9886
Bly	OR	42.3917	-121.0435
Blyn	WA	48.0095	-122.9802
Blythe	CA	33.6535	-114.6218
Blythe	GA	33.3031	-82.2074
Blythedale	MO	40.4752	-93.9275
Blytheville	AR	35.9341	-89.9051
Blythewood	SC	34.2092	-80.9953
Boalsburg	PA	40.778	-77.7744
Board Camp	AR	34.5325	-94.0797
Boardman	NC	34.4301	-78.9426
Boardman	OR	45.8365	-119.6928
Boaz	AL	34.199	-86.1552
Boaz	WI	43.3299	-90.5277
Boaz	WV	39.3688	-81.4884
Bobo	MS	34.1336	-90.6776
Bobtown	PA	39.7603	-79.9848
Bobtown	VA	37.6492	-75.7999
Boca Raton	FL	26.3727	-80.1037
Bock	MN	45.7845	-93.5528
Bodcaw	AR	33.5636	-93.393
Bode	IA	42.868	-94.2862
Bodega	CA	38.3488	-122.9712
Bodega Bay	CA	38.3275	-123.0299
Bodfish	CA	35.5734	-118.4864
Boerne	TX	29.7849	-98.7279
Bogalusa	LA	30.7754	-89.8617
Bogard	MO	39.4579	-93.5239
Bogart	GA	33.9476	-83.5337
Bogata	TX	33.4698	-95.2135
Boggstown	IN	39.5629	-85.9121
Bogota	NJ	40.8743	-74.0297
Bogota	TN	36.162	-89.439
Bogue	KS	39.3595	-99.6874
Bogue	NC	34.6917	-77.0285
Bogue Chitto	MS	32.8323	-88.9184
Bogus Hill	CT	41.5081	-73.463
Bohemia	NY	40.777	-73.1351
Bohners Lake	WI	42.622	-88.2843
Boiling Spring Lakes	NC	34.0439	-78.0749
Boiling Springs	NC	35.2521	-81.6636
Boiling Springs	PA	40.1593	-77.1399
Boiling Springs	SC	35.045	-81.9779
Boise	ID	43.6002	-116.2317
Boise	OK	36.7313	-102.5095
Boissevain	VA	37.2757	-81.3856
Bokchito	OK	34.0154	-96.1416
Bokeelia	FL	26.6814	-82.1416
Bokoshe	OK	35.1904	-94.7904
Bolan	IA	43.371	-93.119
Bolckow	MO	40.1152	-94.8212
Boles	AR	34.7881	-94.0494
Boles Acres	NM	32.82	-105.9777
Boley	OK	35.4899	-96.48
Boligee	AL	32.7681	-88.0286
Bolinas	CA	37.9177	-122.7095
Bolindale	OH	41.2088	-80.7784
Boling	TX	29.2531	-95.9447
Bolingbroke	GA	32.9385	-83.7996
Bolingbrook	IL	41.6881	-88.101
Bolivar	MO	37.6067	-93.4167
Bolivar	MS	33.6607	-91.0518
Bolivar	NY	42.0684	-78.1662
Bolivar	OH	40.6553	-81.4545
Bolivar	PA	40.395	-79.1521
Bolivar	TN	35.264	-89.0119
Bolivar	WV	39.3242	-77.7517
Bolivar Peninsula	TX	29.4898	-94.5685
Bolivia	NC	34.0699	-78.1474
Bolt	WV	37.7616	-81.4164
Bolton	MS	32.3546	-90.4586
Bolton	NC	34.3174	-78.4014
Bolton	OH	40.9392	-81.1291
Bolton	VT	44.3742	-72.886
Bolton Landing	NY	43.564	-73.6525
Bolton Valley	VT	44.4166	-72.8575
Bombay Beach	CA	33.3556	-115.7269
Bon Air	AL	33.2594	-86.3271
Bon Air	TN	35.9333	-85.3701
Bon Air	VA	37.517	-77.5703
Bon Aqua Junction	TN	35.9281	-87.3124
Bon Homme Colony	SD	42.8647	-97.7052
Bon Secour	AL	30.3182	-87.7244
Bonadelle Ranchos	CA	36.9688	-119.8928
Bonanza	AR	35.2318	-94.4161
Bonanza	CO	38.2966	-106.1419
Bonanza	GA	33.4589	-84.3378
Bonanza	OR	42.2003	-121.4067
Bonanza	UT	40.0305	-109.1884
Bonanza Hills	TX	27.7948	-99.4695
Bonanza Mountain Estates	CO	39.9769	-105.4796
Bonaparte	IA	40.7012	-91.8007
Bond	MS	30.902	-89.1657
Bonduel	WI	44.738	-88.4514
Bondurant	IA	41.698	-93.4577
Bondurant	WY	43.1949	-110.4026
Bondville	IL	40.1115	-88.3683
Bone Gap	IL	38.4449	-87.9976
Boneau	MT	48.2951	-109.8738
Bonesteel	SD	43.0775	-98.9468
Bonfield	IL	41.145	-88.054
Bonham	TX	33.588	-96.1901
Bonifay	FL	30.7813	-85.6888
Bonita	CA	32.6732	-117.0061
Bonita	LA	32.9205	-91.6751
Bonita Springs	FL	26.355	-81.7842
Bonne Terre	MO	37.9211	-90.5427
Bonneau	SC	33.3136	-79.9539
Bonneau Beach	SC	33.3221	-79.9886
Bonneauville	PA	39.8104	-77.1363
Bonner Springs	KS	39.0754	-94.8717
Bonner-West Riverside	MT	46.8773	-113.888
Bonners Ferry	ID	48.6936	-116.317
Bonnetsville	NC	35.0057	-78.4019
Bonney	TX	29.3013	-95.4508
Bonney Lake	WA	47.1995	-122.163
Bonnie	IL	38.203	-88.9068
Bonnie Brae	IL	41.5999	-88.0345
Bonnieville	KY	37.3777	-85.9015
Bonny Doon	CA	37.0436	-122.137
Bono	AR	35.9111	-90.8008
Bonsall	CA	33.2749	-117.1919
Boody	IL	39.7644	-89.0467
Booker	TX	36.4561	-100.5402
Boomer	WV	38.1487	-81.2748
Boon	MI	44.2877	-85.6013
Boone	CO	38.2506	-104.261
Boone	IA	42.0493	-93.8725
Boone	NC	36.2138	-81.6652
Boone Grove	IN	41.3546	-87.1341
Boones Mill	VA	37.1156	-79.9514
Booneville	AR	35.1393	-93.9175
Booneville	KY	37.4735	-83.6828
Booneville	MS	34.6644	-88.568
Boonsboro	MD	39.5106	-77.6647
Boonton	NJ	40.9038	-74.4064
Boonville	CA	39.0115	-123.374
Boonville	IN	38.0466	-87.291
Boonville	MO	38.9614	-92.7462
Boonville	NC	36.234	-80.7093
Boonville	NY	43.4809	-75.3296
Booth	WV	39.5976	-80.0191
Boothbay Harbor	ME	43.8556	-69.6233
Boothville	LA	29.3325	-89.4057
Boothwyn	PA	39.8357	-75.4453
Bootjack	CA	37.474	-119.8838
Boquerón	PR	18.2001	-65.8439
Bordelonville	LA	31.1012	-91.9005
Borden	IN	38.472	-85.9482
Bordentown	NJ	40.1497	-74.7077
Borger	TX	35.6594	-101.4024
Boring	OR	45.4313	-122.3725
Boron	CA	35.0198	-117.6659
Boronda	CA	36.6946	-121.6745
Borrego Pass	NM	35.5664	-108.0165
Borrego Springs	CA	33.241	-116.3571
Borup	MN	47.1803	-96.5058
Boscobel	WI	43.1471	-90.7051
Bosque Farms	NM	34.8536	-106.701
Bossier	LA	32.5237	-93.6554
Bostic	NC	35.3625	-81.836
Boston	GA	30.7912	-83.7894
Boston	IN	39.7412	-84.8518
Boston	KY	37.7812	-85.6872
Boston	MA	42.3386	-71.0183
Boston	PA	40.3117	-79.8235
Boston	VA	37.6039	-75.8437
Boston Heights	OH	41.2526	-81.5077
Bostonia	CA	32.819	-116.9423
Bostwick	GA	33.7377	-83.5139
Boswell	IN	40.5172	-87.3753
Boswell	OK	34.0276	-95.87
Boswell	PA	40.1615	-79.0275
Boswell's Corner	VA	38.5037	-77.3721
Bosworth	MO	39.4699	-93.3356
Bothell	WA	47.7735	-122.2044
Bothell East	WA	47.8064	-122.1844
Bothell West	WA	47.8056	-122.2401
Botines	TX	27.7719	-99.4571
Botkins	OH	40.4524	-84.1792
Botsford	CT	41.3588	-73.2672
Bottineau	ND	48.8248	-100.4425
Boulder	CO	40.0244	-105.2513
Boulder	MT	46.2358	-112.1197
Boulder	NV	35.8438	-114.9116
Boulder	UT	37.9228	-111.4319
Boulder	WY	42.7461	-109.7067
Boulder Canyon	SD	44.3971	-103.6046
Boulder Creek	CA	37.1341	-122.1272
Boulder Flats	WY	42.9156	-108.7993
Boulder Hill	IL	41.7104	-88.3338
Boulder Junction	WI	46.1148	-89.6544
Boulevard	CA	32.664	-116.2896
Boulevard Gardens	FL	26.1271	-80.1812
Boulevard Park	WA	47.5134	-122.3148
Bound Brook	NJ	40.5677	-74.5373
Bountiful	UT	40.8725	-111.8612
Bourbon	IN	41.2994	-86.1169
Bourbon	MO	38.1506	-91.2493
Bourbonnais	IL	41.183	-87.8785
Bourg	LA	29.5636	-90.615
Bourne	MA	41.732	-70.6158
Bourneville	OH	39.2829	-83.1596
Bouse	AZ	33.8985	-113.9964
Bouton	IA	41.8511	-94.0106
Boutte	LA	29.8874	-90.3888
Bovey	MN	47.2981	-93.4052
Bovill	ID	46.8587	-116.3936
Bovina	MS	32.35	-90.7379
Bovina	TX	34.5157	-102.8847
Bow	WA	48.5613	-122.4078
Bow Mar	CO	39.6266	-105.0509
Bow Valley	NE	42.7154	-97.2522
Bowbells	ND	48.8022	-102.2458
Bowden	WV	38.9092	-79.7089
Bowdens	NC	35.0619	-78.1084
Bowdle	SD	45.4513	-99.6565
Bowdoinham	ME	44.0212	-69.9013
Bowdon	GA	33.5378	-85.254
Bowdon	ND	47.4685	-99.7089
Bowen	IL	40.2321	-91.0633
Bowers	DE	39.0622	-75.4029
Bowers	PA	40.4859	-75.7432
Bowerston	OH	40.4273	-81.1874
Bowersville	GA	34.3731	-83.0843
Bowersville	OH	39.5808	-83.7233
Bowie	AZ	32.3249	-109.4845
Bowie	MD	38.9547	-76.7388
Bowie	TX	33.557	-97.8461
Bowlegs	OK	35.1473	-96.6693
Bowler	WI	44.8627	-88.9814
Bowles	CA	36.6089	-119.7526
Bowleys Quarters	MD	39.3128	-76.3823
Bowling Green	FL	27.6378	-81.8248
Bowling Green	IN	39.3802	-87.0115
Bowling Green	KY	36.9757	-86.436
Bowling Green	MD	39.6271	-78.805
Bowling Green	MO	39.3448	-91.2025
Bowling Green	OH	41.3777	-83.6496
Bowling Green	VA	38.0533	-77.3475
Bowlus	MN	45.8191	-94.4072
Bowman	AR	35.8168	-90.4962
Bowman	GA	34.2054	-83.0311
Bowman	ND	46.1843	-103.4029
Bowman	SC	33.3483	-80.6843
Bowman	TN	36.0616	-85.0357
Bowmans Addition	MD	39.6863	-78.755
Bowmans Crossing	VA	38.7979	-78.589
Bowmanstown	PA	40.8014	-75.6611
Bowmansville	PA	40.2017	-76.021
Bowmore	NC	34.9358	-79.3
Bowring	OK	36.8787	-96.1197
Box	OK	35.57	-94.9728
Box Canyon	TX	29.5335	-101.1586
Box Elder	MT	48.3231	-110.0177
Box Elder	SD	44.1109	-103.0811
Box Springs	GA	32.5446	-84.6575
Boxford	MA	42.6637	-70.9842
Boxholm	IA	42.1736	-94.1061
Boxley	IN	40.1678	-86.1791
Boy River	MN	47.1678	-94.1241
Boyce	LA	31.3899	-92.6704
Boyce	VA	39.0932	-78.0601
Boyceville	WI	45.0428	-92.0385
Boyd	MN	44.8512	-95.9009
Boyd	MT	45.4541	-109.0697
Boyd	TX	33.0843	-97.5632
Boyd	WI	44.9533	-91.0398
Boyden	IA	43.1891	-96.0032
Boyds	WA	48.7244	-118.1321
Boydton	VA	36.6661	-78.3907
Boyers	PA	41.1075	-79.9009
Boyertown	PA	40.3323	-75.6375
Boyes Hot Springs	CA	38.3126	-122.4887
Boykin	AL	32.0684	-87.2943
Boykin	GA	31.1003	-84.684
Boykin	SC	34.1205	-80.5844
Boykins	VA	36.5778	-77.1989
Boyle	MS	33.7065	-90.7249
Boyne	MI	45.213	-85.0124
Boyne Falls	MI	45.1681	-84.9135
Boynton	OK	35.6494	-95.6541
Boynton Beach	FL	26.5283	-80.0807
Boys	NE	41.256	-96.1284
Boys Ranch	TX	35.5352	-102.2526
Bozeman	MT	45.6832	-111.0538
Braceville	IL	41.2253	-88.2676
Bracey	VA	36.5812	-78.1138
Brackenridge	PA	40.608	-79.74
Brackettville	TX	29.3182	-100.4105
Bradbury	CA	34.1532	-117.9688
Braddock	ND	46.564	-100.0896
Braddock	PA	40.4017	-79.8686
Braddock	VA	38.8319	-77.355
Braddock Heights	MD	39.4095	-77.4936
Braddock Hills	PA	40.4146	-79.8613
Braddyville	IA	40.5806	-95.0312
Braden	TN	35.3685	-89.5718
Bradenton	FL	27.4898	-82.5768
Bradenton Beach	FL	27.4617	-82.6965
Bradenville	PA	40.3236	-79.3403
Bradford	AR	35.422	-91.4552
Bradford	IA	42.6367	-93.2524
Bradford	IL	41.1772	-89.6582
Bradford	NH	43.2717	-71.9618
Bradford	OH	40.1301	-84.4269
Bradford	PA	41.961	-78.6409
Bradford	RI	41.389	-71.7644
Bradford	TN	36.0738	-88.8163
Bradford	VT	43.9959	-72.1245
Bradford Woods	PA	40.6369	-80.0809
Bradfordsville	KY	37.4947	-85.145
Bradfordville	FL	30.5706	-84.2042
Bradgate	IA	42.803	-94.4206
Bradley	AR	33.1001	-93.6569
Bradley	CA	35.8628	-120.8043
Bradley	IL	41.1642	-87.8451
Bradley	ME	44.9118	-68.6215
Bradley	OK	34.878	-97.7087
Bradley	SC	34.0299	-82.2393
Bradley	SD	45.0904	-97.6419
Bradley	WV	37.8679	-81.2156
Bradley Beach	NJ	40.2016	-74.0121
Bradley Gardens	NJ	40.5721	-74.6634
Bradley Junction	FL	27.7946	-81.9782
Bradner	OH	41.3239	-83.4364
Bradshaw	NE	40.8835	-97.7469
Bradshaw	WV	37.3494	-81.7973
Brady	MT	48.0279	-111.8441
Brady	NE	41.0223	-100.3676
Brady	TX	31.1154	-99.3459
Brady	WA	47.0046	-123.5419
Brady Lake	OH	41.1648	-81.3191
Bragg	MO	36.2681	-89.9113
Braggs	OK	35.6633	-95.1983
Braham	MN	45.7223	-93.1722
Braidwood	IL	41.2702	-88.2234
Brainard	NE	41.1817	-97.0023
Brainards	NJ	40.7718	-75.1699
Brainerd	MN	46.3553	-94.1984
Braintree	MA	42.2062	-71.0023
Braman	OK	36.9236	-97.3358
Brambleton	VA	38.9802	-77.5328
Bramwell	WV	37.3295	-81.3077
Branch	AR	35.3083	-93.9554
Branch	LA	30.3386	-92.2857
Branchdale	PA	40.6732	-76.3222
Branchville	CT	41.2678	-73.4434
Branchville	NJ	41.1472	-74.749
Branchville	SC	33.2517	-80.8161
Branchville	VA	36.5698	-77.2501
Brandenburg	KY	37.997	-86.1803
Brandermill	VA	37.434	-77.6506
Brandon	CO	38.4464	-102.4412
Brandon	FL	27.936	-82.2993
Brandon	IA	42.315	-92.0031
Brandon	MN	45.9669	-95.594
Brandon	MS	32.2781	-89.9907
Brandon	MT	45.466	-112.1339
Brandon	SD	43.5929	-96.5838
Brandon	VT	43.8105	-73.0903
Brandon	WI	43.7354	-88.7821
Brandonville	PA	40.8601	-76.1689
Brandonville	WV	39.6671	-79.6277
Brandsville	MO	36.6507	-91.6965
Brandt	OH	39.9027	-84.0907
Brandt	SD	44.6669	-96.6252
Brandy Station	VA	38.495	-77.89
Brandywine	MD	38.6821	-76.8853
Brandywine	WV	38.6194	-79.2406
Brandywine Bay	NC	34.7404	-76.83
Branford	FL	29.9623	-82.9243
Branford Center	CT	41.2777	-72.8161
Bransford	TN	36.5133	-86.2853
Branson	CO	37.0155	-103.8838
Branson	MO	36.6123	-93.2918
Branson West	MO	36.6886	-93.3931
Brant Lake	SD	43.9308	-96.9435
Brant Lake South	SD	43.9109	-96.9408
Brantley	AL	31.582	-86.2568
Brantleyville	AL	33.2193	-86.8825
Braselton	GA	34.1076	-83.8129
Brashear	MO	40.1483	-92.3788
Brasher Falls	NY	44.814	-74.7889
Brass Castle	NJ	40.7631	-75.0264
Braswell	GA	33.9835	-84.9584
Bratenahl	OH	41.555	-81.605
Brattleboro	VT	42.8616	-72.5592
Brave	PA	39.7256	-80.2602
Brawley	CA	32.9785	-115.5286
Braxton	MS	32.0264	-89.9715
Bray	OK	34.6084	-97.8175
Braymer	MO	39.5902	-93.7959
Brayton	IA	41.5447	-94.9303
Brazil	IN	39.5224	-87.1245
Brazoria	TX	29.0447	-95.5647
Brazos	NM	36.7528	-106.5599
Brazos	TX	32.6623	-98.1236
Brazos Country	TX	29.7531	-96.038
Brea	CA	33.9252	-117.8651
Breaks	VA	37.3007	-82.2792
Breathedsville	MD	39.546	-77.7245
Breaux Bridge	LA	30.2831	-91.9059
Breckenridge	CO	39.4995	-106.0432
Breckenridge	MI	43.4077	-84.4785
Breckenridge	MN	46.2659	-96.5846
Breckenridge	MO	39.7615	-93.8052
Breckenridge	OK	36.4572	-97.7255
Breckenridge	TX	32.7568	-98.913
Breckenridge Hills	MO	38.7158	-90.3684
Breckinridge Center	KY	37.6833	-87.8654
Brecksville	OH	41.3072	-81.6199
Brecon	OH	39.2797	-84.3532
Breda	IA	42.184	-94.975
Breedsville	MI	42.3503	-86.0674
Breese	IL	38.6138	-89.5237
Breesport	NY	42.184	-76.7359
Breezy Point	MN	46.6091	-94.2073
Breinigsville	PA	40.5389	-75.6348
Bremen	GA	33.7108	-85.1519
Bremen	IN	41.4488	-86.1507
Bremen	KS	39.8978	-96.7955
Bremen	KY	37.3637	-87.2222
Bremen	OH	39.706	-82.4299
Bremerton	WA	47.5399	-122.717
Bremond	TX	31.1657	-96.676
Brenda	AZ	33.6721	-113.9379
Brenham	TX	30.1582	-96.3956
Brent	AL	32.9449	-87.1721
Brent	FL	30.4719	-87.2507
Brent	OK	35.3662	-94.7925
Brentford	SD	45.1592	-98.3226
Brenton	WV	37.6013	-81.6363
Brentwood	CA	37.9356	-121.719
Brentwood	MD	38.9439	-76.957
Brentwood	MO	38.6194	-90.3475
Brentwood	NY	40.7839	-73.2522
Brentwood	PA	40.3734	-79.9758
Brentwood	TN	35.9939	-86.7708
Brentwood Colony	SD	45.1548	-99.3022
Bressler	PA	40.2319	-76.819
Bret Harte	CA	37.6021	-121.0044
Brethren	MI	44.3048	-86.0167
Bretzville	IN	38.2965	-86.8663
Brevard	NC	35.2478	-82.7285
Brevig Mission	AK	65.3432	-166.5089
Brewer	ME	44.7845	-68.7346
Brewer	MO	37.7836	-89.918
Brewerton	NY	43.2324	-76.1448
Brewster	KS	39.3631	-101.3771
Brewster	MA	41.7609	-70.0704
Brewster	MN	43.6973	-95.4645
Brewster	NE	41.9383	-99.865
Brewster	NY	41.3962	-73.6163
Brewster	OH	40.7115	-81.6078
Brewster	WA	48.107	-119.7698
Brewster Heights	NY	41.4073	-73.6286
Brewster Hill	NY	41.4213	-73.6069
Brewton	AL	31.1092	-87.0766
Breñas	PR	18.4733	-66.3346
Brian Head	UT	37.6977	-112.8416
Briar	TX	33.019	-97.5754
Briar Chapel	NC	35.8242	-79.1168
Briar Creek	PA	41.0492	-76.284
Briarcliff	AR	36.272	-92.2821
Briarcliff	TX	30.4093	-98.0445
Briarcliff Manor	NY	41.1403	-73.8475
Briarcliffe Acres	SC	33.7901	-78.749
Briaroaks	TX	32.4954	-97.3033
Briartown	OK	35.2973	-95.2386
Briarwood	KY	38.2781	-85.5925
Briarwood	ND	46.787	-96.7948
Briarwood Estates	MO	38.1561	-90.5866
Brice	OH	39.9172	-82.8319
Brice Prairie	WI	43.9375	-91.3074
Bricelyn	MN	43.5607	-93.8131
Brices Creek	NC	35.037	-77.0819
Briceville	TN	36.1778	-84.1836
Brick Center	CO	39.5912	-104.4608
Brickerville	PA	40.2268	-76.2865
Bridge	LA	29.9408	-90.1566
Bridge	TX	30.0309	-93.8381
Bridge Creek	OK	35.2335	-97.7347
Bridgehampton	NY	40.9411	-72.3057
Bridgeport	AL	34.9493	-85.7238
Bridgeport	CA	38.2552	-119.2104
Bridgeport	CT	41.1874	-73.1958
Bridgeport	IL	38.7099	-87.7586
Bridgeport	KS	38.6271	-97.614
Bridgeport	MI	43.3708	-83.882
Bridgeport	NE	41.6647	-103.0971
Bridgeport	NJ	39.8009	-75.3469
Bridgeport	NY	43.1592	-75.9639
Bridgeport	OH	40.0646	-80.7489
Bridgeport	OK	35.5476	-98.3775
Bridgeport	PA	40.1041	-75.3435
Bridgeport	TX	33.2104	-97.7725
Bridgeport	WA	48.007	-119.6725
Bridgeport	WV	39.3034	-80.2429
Bridger	MT	45.8042	-110.8964
Bridger	SD	44.5421	-101.9136
Bridgeton	IN	39.6455	-87.1764
Bridgeton	MO	38.7733	-90.417
Bridgeton	NC	35.1278	-77.0126
Bridgeton	NJ	39.4292	-75.2286
Bridgetown	MS	34.8897	-89.9048
Bridgetown	OH	39.1551	-84.6359
Bridgeview	IL	41.7403	-87.8066
Bridgeville	DE	38.7252	-75.6029
Bridgeville	NJ	40.8442	-75.0318
Bridgeville	NY	41.631	-74.6276
Bridgeville	PA	40.3582	-80.1076
Bridgewater	CT	41.5348	-73.3646
Bridgewater	IA	41.2471	-94.6689
Bridgewater	MA	41.9724	-70.9788
Bridgewater	NY	42.8787	-75.252
Bridgewater	PA	40.7051	-80.3004
Bridgewater	SD	43.5502	-97.4984
Bridgewater	VA	38.3885	-78.9645
Bridgewater Center	NJ	40.6027	-74.6461
Bridgman	MI	41.9352	-86.5671
Bridgton	ME	44.0765	-70.7155
Brielle	NJ	40.1055	-74.0637
Brier	WA	47.7924	-122.2734
Brigantine	NJ	39.4139	-74.3779
Briggs	OK	35.9218	-94.8785
Briggs	TX	30.8895	-97.9218
Briggsdale	CO	40.636	-104.3243
Briggsville	WI	43.6603	-89.5928
Brigham	UT	41.5059	-112.0514
Bright	IN	39.2249	-84.8623
Brighton	AL	33.4396	-86.9454
Brighton	CO	39.9657	-104.7942
Brighton	IA	41.1747	-91.8212
Brighton	IL	39.0409	-90.14
Brighton	MI	42.5297	-83.7845
Brighton	NY	43.1185	-77.581
Brighton	TN	35.4813	-89.7354
Brighton	UT	40.6107	-111.6039
Brightwaters	NY	40.7164	-73.2615
Brightwood	VA	38.414	-78.1847
Brilliant	AL	34.0257	-87.769
Brilliant	OH	40.2682	-80.6376
Brillion	WI	44.1735	-88.0678
Brimfield	IL	40.837	-89.8806
Brimfield	IN	41.4568	-85.4018
Brimfield	OH	41.0955	-81.3511
Brimhall Nizhoni	NM	35.7917	-108.6297
Brimley	MI	46.4073	-84.5833
Brimson	MO	40.1449	-93.7384
Brinckerhoff	NY	41.5535	-73.8629
Bringhurst	IN	40.5269	-86.5252
Brinkley	AR	34.8898	-91.1898
Brinnon	WA	47.6686	-122.9166
Brinsmade	ND	48.184	-99.3236
Brinson	GA	30.9784	-84.7379
Briny Breezes	FL	26.5089	-80.0522
Brisas del Campanero	PR	18.4316	-66.2261
Brisbane	CA	37.6758	-122.3833
Brisbin	PA	40.8385	-78.3512
Bristol	CT	41.6816	-72.9407
Bristol	FL	30.4255	-84.9773
Bristol	GA	31.4517	-82.2148
Bristol	IN	41.7186	-85.8247
Bristol	NH	43.6034	-71.7342
Bristol	PA	40.1028	-74.8523
Bristol	SD	45.3438	-97.745
Bristol	TN	36.5585	-82.217
Bristol	TX	32.4448	-96.5677
Bristol	VA	36.617	-82.1576
Bristol	VT	44.1377	-73.0913
Bristol	WI	42.5323	-88.0091
Bristow	IA	42.7738	-92.9079
Bristow	NE	42.8408	-98.5833
Bristow	OK	35.8336	-96.3944
Bristow Cove	AL	34.1092	-86.241
Britt	IA	43.0984	-93.8031
Brittany Farms-The Highlands	PA	40.2685	-75.2166
Britton	MI	41.9877	-83.8305
Britton	SD	45.7924	-97.7529
Broad Brook	CT	41.9112	-72.5411
Broad Creek	NC	34.7341	-76.919
Broad Top	PA	40.2012	-78.1406
Broadalbin	NY	43.0555	-74.1954
Broaddus	TX	31.305	-94.27
Broadland	SD	44.4938	-98.3466
Broadlands	IL	39.9087	-87.9971
Broadlands	VA	39.0136	-77.517
Broadmoor	CA	37.6915	-122.4813
Broadus	MT	45.4431	-105.4083
Broadview	IL	41.8584	-87.8562
Broadview	MT	46.0988	-108.8789
Broadview	NM	35.2257	-107.8761
Broadview Heights	OH	41.3182	-81.6793
Broadview Park	FL	26.0987	-80.2085
Broadwater	NE	41.598	-102.8525
Broadway	NC	35.4573	-79.0572
Broadway	NJ	40.7356	-75.0495
Broadway	VA	38.6085	-78.8014
Broadwell	IL	40.0669	-89.4428
Brock	NE	40.4805	-95.9601
Brock Hall	MD	38.8559	-76.7424
Brocket	ND	48.2108	-98.3554
Brockport	NY	43.2133	-77.9408
Brockton	MA	42.0825	-71.0246
Brockton	MT	48.1559	-104.903
Brockton	PA	40.7508	-76.0676
Brockway	MT	47.2992	-105.7644
Brockway	PA	41.2471	-78.7924
Brocton	IL	39.7154	-87.9336
Brocton	NY	42.3897	-79.4428
Brodhead	KY	37.4065	-84.4166
Brodhead	WI	42.6168	-89.3756
Brodheadsville	PA	40.9284	-75.4019
Brodnax	VA	36.703	-78.0319
Broeck Pointe	KY	38.2959	-85.5851
Brogan	OR	44.2475	-117.5187
Brogden	NC	35.2956	-78.0294
Broken Arrow	OK	36.0365	-95.781
Broken Bow	NE	41.4052	-99.6408
Broken Bow	OK	34.0289	-94.7414
Bromide	OK	34.4183	-96.4948
Bromley	KY	39.0777	-84.5613
Bronaugh	MO	37.6937	-94.4686
Bronson	FL	29.4491	-82.6385
Bronson	IA	42.409	-96.2105
Bronson	KS	37.8958	-95.0731
Bronson	MI	41.8721	-85.1908
Bronte	TX	31.8861	-100.2951
Bronwood	GA	31.8305	-84.3643
Bronxville	NY	40.9395	-73.8264
Brook	IN	40.8661	-87.3657
Brook Forest	CO	39.5739	-105.3944
Brook Highland	AL	33.438	-86.6853
Brook Park	MN	45.9484	-93.0728
Brook Park	OH	41.4043	-81.8203
Brookdale	CA	37.1057	-122.1106
Brookdale	NJ	40.8343	-74.1798
Brookdale	SC	33.5208	-80.8384
Brooker	FL	29.8876	-82.3327
Brookeville	MD	39.1825	-77.0597
Brookfield	IL	41.8251	-87.8475
Brookfield	MA	42.215	-72.1027
Brookfield	MO	39.7853	-93.078
Brookfield	NJ	40.815	-75.0718
Brookfield	WI	43.0643	-88.1178
Brookfield Center	CT	41.4624	-73.3875
Brookfield Center	OH	41.2384	-80.5547
Brookford	NC	35.7031	-81.3445
Brookhaven	GA	33.8612	-84.3385
Brookhaven	MS	31.5806	-90.4434
Brookhaven	NY	40.7767	-72.9078
Brookhaven	PA	39.8711	-75.3913
Brookhaven	WV	39.6062	-79.8829
Brookhurst	WY	42.861	-106.2288
Brookings	OR	42.0724	-124.3049
Brookings	SD	44.3034	-96.7873
Brookland	AR	35.8971	-90.5717
Brooklawn	NJ	39.8794	-75.1204
Brooklet	GA	32.3891	-81.67
Brookline	MA	42.3239	-71.142
Brooklyn	CT	41.7897	-71.9548
Brooklyn	IA	41.7321	-92.445
Brooklyn	IL	38.6542	-90.1679
Brooklyn	IN	39.5445	-86.3699
Brooklyn	MI	42.1055	-84.2488
Brooklyn	OH	41.4347	-81.7492
Brooklyn	WI	42.8496	-89.3764
Brooklyn Center	MN	45.068	-93.3178
Brooklyn Heights	MO	37.1694	-94.3855
Brooklyn Heights	OH	41.4199	-81.6653
Brooklyn Park	MD	39.2195	-76.6209
Brooklyn Park	MN	45.1109	-93.3491
Brookmont	MD	38.9538	-77.129
Brookneal	VA	37.0478	-78.9539
Brookport	IL	37.1258	-88.626
Brookridge	FL	28.5481	-82.49
Brooks	CA	38.7369	-122.1468
Brooks	GA	33.2933	-84.4514
Brooks	KY	38.0665	-85.7165
Brooks	MN	47.8165	-96.0035
Brooks	MT	47.2053	-109.4211
Brooks	OR	45.0509	-122.9574
Brooks Mill	PA	40.3738	-78.4234
Brooksburg	IN	38.7359	-85.2453
Brookshire	TX	29.7824	-95.9514
Brookside	AL	33.6346	-86.9063
Brookside	CO	38.4135	-105.1909
Brookside	DE	39.6662	-75.7066
Brookside	NJ	40.7946	-74.564
Brookside	OH	40.0709	-80.7608
Brookside	TX	29.5908	-95.318
Brookston	IN	40.6009	-86.8664
Brookston	MN	46.8651	-92.6017
Brookston	TX	33.6235	-95.7001
Brooksville	FL	28.5166	-82.4047
Brooksville	KY	38.6794	-84.0653
Brooksville	MS	33.2367	-88.5781
Brooksville	OK	35.2097	-96.9611
Brooktondale	NY	42.382	-76.397
Brooktrails	CA	39.4433	-123.3938
Brooktree Park	ND	47.0039	-96.8957
Brookview	MD	38.574	-75.793
Brookville	IN	39.4233	-85.0102
Brookville	KS	38.7736	-97.8645
Brookville	NY	40.8079	-73.5701
Brookville	OH	39.8395	-84.4173
Brookville	PA	41.1617	-79.0827
Brookwood	AL	33.2398	-87.3315
Broomall	PA	39.9688	-75.3541
Broomes Island	MD	38.4114	-76.5488
Broomfield	CO	39.9536	-105.0508
Broomtown	AL	34.3657	-85.5321
Brooten	MN	45.5001	-95.1157
Broseley	MO	36.6754	-90.2441
Brothertown	WI	43.975	-88.3175
Broughton	IL	37.9339	-88.4624
Broughton	OH	41.088	-84.535
Broussard	LA	30.1408	-91.9561
Browerville	MN	46.0805	-94.8646
Brown	MI	43.2115	-82.9884
Brown Deer	WI	43.1743	-87.975
Brown Station	MD	38.8553	-76.7971
Browndale	PA	41.6549	-75.4557
Browndell	TX	31.1254	-93.9801
Brownell	KS	38.6406	-99.7443
Brownfield	TX	33.1755	-102.2734
Brownfields	LA	30.5434	-91.1241
Browning	IL	40.127	-90.373
Browning	MO	40.0349	-93.1603
Browning	MT	48.5563	-113.0151
Brownington	MO	38.2444	-93.7227
Brownlee	NE	42.2892	-100.6242
Brownlee Park	MI	42.3283	-85.1337
Browns	IL	38.3775	-87.9832
Browns Crossing	IN	39.4068	-86.5018
Browns Lake	WI	42.6895	-88.2377
Browns Mills	NJ	39.9731	-74.5692
Browns Point	WA	47.3038	-122.4367
Browns Valley	MN	45.5947	-96.8327
Brownsboro	KY	38.2629	-85.6659
Brownsboro	TX	32.2984	-95.613
Brownsboro Farm	KY	38.3036	-85.593
Brownsburg	IN	39.8344	-86.3857
Brownsdale	FL	30.8942	-87.215
Brownsdale	MN	43.7404	-92.8682
Brownstown	IL	38.9942	-88.9553
Brownstown	IN	38.8791	-86.0477
Brownstown	PA	40.1271	-76.2182
Brownsville	FL	25.8216	-80.2418
Brownsville	IN	39.6648	-85.0034
Brownsville	KY	37.1949	-86.2653
Brownsville	LA	32.4883	-92.1618
Brownsville	MD	39.3782	-77.6616
Brownsville	MN	43.7011	-91.288
Brownsville	OH	39.9412	-82.2492
Brownsville	OR	44.3922	-122.9833
Brownsville	PA	40.0189	-79.89
Brownsville	TN	35.589	-89.2579
Brownsville	TX	25.9957	-97.4508
Brownsville	WI	43.6146	-88.4952
Brownton	MN	44.7325	-94.3509
Browntown	PA	41.3139	-75.7827
Browntown	SC	34.2053	-80.316
Browntown	WI	42.5788	-89.7894
Brownville	NE	40.3976	-95.6611
Brownville	NJ	40.3996	-74.2933
Brownville	NY	44.0053	-75.9831
Brownville Junction	ME	45.3487	-69.0561
Brownwood	TX	31.7129	-98.9771
Broxton	GA	31.6251	-82.8875
Bruce	MS	33.9909	-89.3455
Bruce	SD	44.4378	-96.8906
Bruce	WI	45.4635	-91.2793
Bruce Crossing	MI	46.5394	-89.1779
Bruceton	TN	36.0349	-88.2466
Bruceton Mills	WV	39.6594	-79.6406
Brucetown	VA	39.2507	-78.0609
Bruceville	IN	38.758	-87.4154
Bruceville-Eddy	TX	31.308	-97.2574
Bruin	PA	41.0544	-79.7273
Brule	NE	41.0947	-101.8885
Brule	WI	46.5584	-91.5709
Brumley	MO	38.088	-92.4845
Brundage	TX	28.574	-99.6701
Brundidge	AL	31.7176	-85.8175
Bruneau	ID	42.8728	-115.7952
Brunersburg	OH	41.3075	-84.3919
Bruni	TX	27.4282	-98.8322
Bruning	NE	40.3358	-97.5664
Bruno	MN	46.281	-92.6681
Bruno	NE	41.283	-96.9609
Bruno	WV	37.6909	-81.879
Brunson	SC	32.9243	-81.1886
Brunsville	IA	42.811	-96.2664
Brunswick	GA	31.1361	-81.4669
Brunswick	MD	39.318	-77.6253
Brunswick	ME	43.8875	-69.9426
Brunswick	MO	39.4272	-93.1272
Brunswick	NC	34.2788	-78.7177
Brunswick	NE	42.3377	-97.9718
Brunswick	OH	41.2458	-81.8166
Brush	CO	40.2593	-103.6363
Brush Creek	OK	36.4165	-94.7839
Brush Fork	WV	37.2773	-81.2392
Brush Prairie	WA	45.725	-122.5483
Brushton	NY	44.8307	-74.5119
Brushy	OK	35.5616	-94.7475
Brushy Creek	TX	30.5128	-97.7394
Brusly	LA	30.3942	-91.2516
Brussels	IL	38.9485	-90.589
Brutus	MI	45.4944	-84.7818
Bryan	OH	41.4703	-84.5481
Bryan	TX	30.666	-96.381
Bryans Road	MD	38.6044	-77.0923
Bryant	AR	34.6151	-92.4913
Bryant	IL	40.4654	-90.0949
Bryant	IN	40.5358	-84.9633
Bryant	OK	35.3923	-96.0623
Bryant	SD	44.5899	-97.4673
Bryant	WA	48.2465	-122.1781
Bryantown	MD	38.5488	-76.8422
Bryce	AZ	32.9258	-109.8231
Bryce Canyon	UT	37.682	-112.1616
Bryceland	LA	32.445	-92.9901
Bryn Athyn	PA	40.1411	-75.0674
Bryn Mawr	PA	40.0208	-75.3162
Bryn Mawr-Skyway	WA	47.495	-122.2406
Bryson	NC	35.4266	-83.4473
Bryson	TX	33.1656	-98.3888
Buccaneer Bay	NE	41.0492	-95.9662
Buchanan	GA	33.8005	-85.1798
Buchanan	MI	41.8283	-86.366
Buchanan	ND	47.0626	-98.829
Buchanan	NY	41.2632	-73.945
Buchanan	TN	36.434	-88.2028
Buchanan	VA	37.5209	-79.6911
Buchanan Dam	TX	30.8157	-98.4527
Buchanan Lake	TX	30.8602	-98.4343
Buchtel	OH	39.4635	-82.1804
Buck Creek	IN	40.4875	-86.7622
Buck Grove	IA	41.9177	-95.3952
Buck Meadows	CA	37.807	-120.0752
Buck Run	PA	40.7068	-76.3212
Buckatunna	MS	31.5532	-88.5343
Buckeye	AZ	33.4316	-112.6416
Buckeye	IA	42.4195	-93.3758
Buckeye Lake	OH	39.9364	-82.4814
Buckeystown	MD	39.3241	-77.4281
Buckhall	VA	38.7156	-77.447
Buckhannon	WV	38.9927	-80.2282
Buckhead	GA	31.8618	-81.2603
Buckhead Ridge	FL	27.1325	-80.8851
Buckholts	TX	30.874	-97.1289
Buckhorn	CA	38.4548	-120.5323
Buckhorn	KY	37.3466	-83.4698
Buckhorn	NM	33.0315	-108.6944
Buckhorn	PA	41.0204	-76.4932
Buckingham	FL	26.6455	-81.7474
Buckingham	IL	41.0471	-88.1749
Buckingham Courthouse	VA	37.5559	-78.5514
Buckland	AK	65.9765	-161.1394
Buckland	OH	40.6234	-84.26
Buckley	IL	40.5973	-88.0377
Buckley	MI	44.5	-85.6744
Buckley	WA	47.1622	-122.0203
Bucklin	KS	37.5486	-99.6344
Bucklin	MO	39.784	-92.8881
Buckman	MN	45.8973	-94.094
Buckner	AR	33.3573	-93.4356
Buckner	IL	37.981	-89.0157
Buckner	KY	38.3899	-85.4526
Buckner	MO	39.1325	-94.1968
Bucks	AL	31.0169	-88.0264
Bucks Lake	CA	39.8796	-121.1991
Buckshot	AZ	32.7403	-114.4831
Buckskin	IN	38.2255	-87.4148
Bucksport	ME	44.5884	-68.7986
Bucksport	SC	33.6652	-79.1158
Bucoda	WA	46.7953	-122.8698
Bucyrus	KS	38.7209	-94.7083
Bucyrus	ND	46.0646	-102.7883
Bucyrus	OH	40.8051	-82.9716
Bud	WV	37.5248	-81.3805
Buda	IL	41.329	-89.6793
Buda	TX	30.0804	-97.8557
Budd Lake	NJ	40.8735	-74.7368
Bude	MS	31.4624	-90.8523
Buell	MO	39.0324	-91.4407
Buellton	CA	34.6155	-120.1942
Buena	NJ	39.5292	-74.9452
Buena	WA	46.4277	-120.3182
Buena Park	CA	33.8574	-118.0074
Buena Vista	CA	38.2975	-120.9174
Buena Vista	CO	38.832	-106.1387
Buena Vista	GA	32.3185	-84.5176
Buena Vista	MI	43.4175	-83.9005
Buena Vista	PA	40.2777	-79.8005
Buena Vista	PR	17.9965	-66.0516
Buena Vista	TX	26.2941	-98.6109
Buena Vista	VA	37.7293	-79.3581
Buenaventura Lakes	FL	28.3334	-81.3522
Buffalo	AR	36.1691	-92.4379
Buffalo	IA	41.4613	-90.7689
Buffalo	IL	39.8499	-89.4091
Buffalo	IN	40.8894	-86.7361
Buffalo	KS	37.7091	-95.6969
Buffalo	KY	37.507	-85.699
Buffalo	MN	45.1795	-93.864
Buffalo	MO	37.6452	-93.0966
Buffalo	ND	46.9193	-97.5506
Buffalo	NY	42.8925	-78.8597
Buffalo	OH	39.9169	-81.5204
Buffalo	OK	36.8294	-99.6377
Buffalo	SC	34.7244	-81.6844
Buffalo	SD	45.5864	-103.5435
Buffalo	TX	31.4589	-96.0662
Buffalo	WI	44.2232	-91.8659
Buffalo	WV	38.6118	-81.9816
Buffalo	WY	44.3385	-106.7153
Buffalo Center	IA	43.3894	-93.9428
Buffalo Gap	SD	43.4922	-103.3153
Buffalo Gap	TX	32.2833	-99.8342
Buffalo Grove	IL	42.166	-87.9618
Buffalo Lake	MN	44.7368	-94.617
Buffalo Prairie	IL	41.3409	-90.8482
Buffalo Soapstone	AK	61.6844	-149.1212
Buffalo Springs	TX	33.5337	-101.6976
Buffington	PA	39.93	-79.8391
Buford	GA	34.1186	-83.9886
Buford	OH	39.072	-83.8393
Buford	SC	34.748	-80.6285
Bug Tussle	OK	35.0333	-95.6756
Buhl	ID	42.5984	-114.7595
Buhl	MN	47.4986	-92.7811
Buhler	KS	38.1384	-97.7706
Buies Creek	NC	35.4079	-78.7432
Bulger	PA	40.3766	-80.323
Bull Creek	MO	36.7152	-93.2019
Bull Hollow	OK	36.3046	-94.9008
Bull Lake	MT	48.2295	-115.8526
Bull Mountain	OR	45.4126	-122.832
Bull Run	VA	38.8398	-77.4898
Bull Run Mountain Estates	VA	38.9092	-77.6667
Bull Shoals	AR	36.3736	-92.5915
Bull Valley	IL	42.3235	-88.3609
Bullard	TX	32.1442	-95.3175
Bullhead	AZ	35.1274	-114.556
Bullhead	SD	45.7728	-101.0814
Bulls Gap	TN	36.2616	-83.0788
Bulpitt	IL	39.5919	-89.4258
Bulverde	TX	29.7745	-98.435
Buna	TX	30.4427	-93.9607
Bunceton	MO	38.7897	-92.7987
Bunch	OK	35.6989	-94.7402
Buncombe	IL	37.4711	-88.9747
Bunk Foss	WA	47.9617	-122.0944
Bunker	MO	37.4576	-91.2116
Bunker Hill	IL	39.0415	-89.9511
Bunker Hill	IN	40.6601	-86.1014
Bunker Hill	KS	38.8753	-98.6989
Bunker Hill	OR	43.3474	-124.2123
Bunker Hill	TX	29.7648	-95.5317
Bunkerville	NV	36.7568	-114.132
Bunkie	LA	30.9537	-92.1881
Bunn	NC	35.9591	-78.2519
Bunnell	FL	29.4187	-81.3195
Bunnlevel	NC	35.3065	-78.7591
Bunola	PA	40.2336	-79.9505
Buras	LA	29.3537	-89.524
Burbank	CA	34.1901	-118.3264
Burbank	IL	41.7444	-87.7685
Burbank	OH	40.9862	-81.9948
Burbank	OK	36.6961	-96.7281
Burbank	SD	42.7461	-96.8327
Burbank	WA	46.1984	-118.9834
Burchard	NE	40.1493	-96.3486
Burchinal	IA	43.0648	-93.2785
Burden	KS	37.3156	-96.7554
Burdett	KS	38.1935	-99.5265
Burdett	NY	42.4169	-76.844
Burdette	AR	35.8153	-89.9464
Burdick	KS	38.5589	-96.8472
Bureau Junction	IL	41.2894	-89.3645
Burfordville	MO	37.3677	-89.8098
Burgaw	NC	34.5515	-77.923
Burgess	MO	37.5569	-94.6155
Burgettstown	PA	40.3813	-80.3926
Burgin	KY	37.7575	-84.7607
Burgoon	OH	41.2674	-83.2507
Burien	WA	47.4756	-122.3447
Burkburnett	TX	34.0746	-98.5675
Burke	NY	44.9031	-74.17
Burke	SD	43.1828	-99.2923
Burke	TX	31.2357	-94.7648
Burke	VA	38.7777	-77.2626
Burke Centre	VA	38.7912	-77.3006
Burkesville	KY	36.7901	-85.3646
Burket	IN	41.1549	-85.9687
Burkettsville	OH	40.3529	-84.6427
Burkeville	VA	37.1879	-78.1944
Burkittsville	MD	39.3935	-77.6278
Burleigh	NJ	39.0472	-74.8467
Burleson	TX	32.5165	-97.3274
Burley	ID	42.5374	-113.7913
Burley	WA	47.416	-122.6447
Burlingame	CA	37.59	-122.3633
Burlingame	KS	38.7519	-95.8358
Burlington	CO	39.3042	-102.2715
Burlington	IA	40.8071	-91.1237
Burlington	IL	42.0529	-88.5689
Burlington	IN	40.482	-86.3946
Burlington	KS	38.1933	-95.7454
Burlington	KY	39.0223	-84.7216
Burlington	MA	42.5032	-71.2017
Burlington	MI	42.1038	-85.0775
Burlington	NC	36.0761	-79.4683
Burlington	ND	48.2572	-101.4146
Burlington	NJ	40.0788	-74.8525
Burlington	OH	38.4115	-82.5262
Burlington	OK	36.9002	-98.4234
Burlington	PA	41.7841	-76.6073
Burlington	TX	31.0046	-96.9915
Burlington	VT	44.4919	-73.2389
Burlington	WA	48.4664	-122.3289
Burlington	WI	42.6752	-88.2719
Burlington	WV	39.337	-78.9222
Burlington	WY	44.4471	-108.432
Burlington Flats	NY	42.7403	-75.1843
Burlington Junction	MO	40.4466	-95.0667
Burlison	TN	35.5569	-89.7846
Burna	KY	37.2448	-88.3579
Burnet	TX	30.7506	-98.2382
Burnett	IN	39.544	-87.2992
Burnett	WI	43.5065	-88.7084
Burnettown	SC	33.5211	-81.8647
Burnettsville	IN	40.7612	-86.5947
Burney	CA	40.8894	-121.6755
Burney	IN	39.3181	-85.6398
Burneyville	OK	33.8901	-97.2924
Burnham	IL	41.6395	-87.545
Burnham	PA	40.6343	-77.563
Burns	IN	38.8171	-86.8937
Burns	KS	38.0897	-96.8877
Burns	OR	43.5883	-119.0613
Burns	TN	36.0578	-87.3204
Burns	WY	41.1909	-104.359
Burns Flat	OK	35.3547	-99.175
Burns Harbor	IN	41.6189	-87.1259
Burnside	AZ	35.7534	-109.6248
Burnside	KY	37.0043	-84.6437
Burnside	PA	40.8124	-78.798
Burnsville	MN	44.7644	-93.2794
Burnsville	MS	34.832	-88.3187
Burnsville	NC	35.9163	-82.2977
Burnsville	WV	38.8555	-80.6527
Burnt Cabins	PA	40.078	-77.8981
Burnt Mills	MD	39.034	-76.9983
Burnt Prairie	IL	38.2509	-88.2583
Burnt Ranch	CA	40.8113	-123.5083
Burnt Store Marina	FL	26.7671	-82.0514
Burr	NE	40.5359	-96.2998
Burr Oak	IA	43.458	-91.8619
Burr Oak	KS	39.8703	-98.3057
Burr Oak	MI	41.8474	-85.3239
Burr Ridge	IL	41.7479	-87.9201
Burrows	IN	40.6772	-86.5092
Burrton	KS	38.0237	-97.6715
Burt	IA	43.1991	-94.2213
Burt	MI	43.2357	-83.9031
Burton	IL	39.9079	-91.2493
Burton	MI	43.0007	-83.6182
Burton	NE	42.9119	-99.5919
Burton	OH	41.4688	-81.1493
Burton	SC	32.4248	-80.7406
Burton	TX	30.1858	-96.6031
Burtons Bridge	IL	42.2779	-88.2304
Burtonsville	MD	39.1209	-76.9367
Burtrum	MN	45.8658	-94.6874
Burwell	NE	41.78	-99.1342
Busby	MT	45.5256	-106.9775
Bush	IL	37.8419	-89.1299
Bushland	TX	35.2029	-102.059
Bushnell	FL	28.6869	-82.1144
Bushnell	IL	40.5516	-90.5047
Bushnell	NE	41.2327	-103.8911
Bushnell	SD	44.3274	-96.6423
Bushong	KS	38.6428	-96.2567
Bushton	KS	38.5123	-98.396
Bushyhead	OK	36.4617	-95.5052
Bussey	IA	41.2054	-92.8843
Busti	NY	42.0423	-79.2789
Butler	AL	32.0965	-88.2108
Butler	GA	32.5572	-84.2373
Butler	IL	39.1975	-89.5322
Butler	IN	41.4271	-84.8723
Butler	KY	38.7875	-84.3712
Butler	MO	38.2594	-94.3395
Butler	NJ	40.9978	-74.347
Butler	OH	40.5902	-82.4202
Butler	OK	36.5387	-94.7406
Butler	PA	40.8616	-79.8962
Butler	SD	45.262	-97.7116
Butler	TN	36.3571	-82.0356
Butler	WI	43.1084	-88.0722
Butler Beach	FL	29.7989	-81.2648
Butlertown	MD	39.2822	-76.0992
Butlerville	IN	39.0326	-85.5129
Butlerville	OH	39.3016	-84.0904
Butner	NC	36.1343	-78.7407
Butte	AK	61.534	-148.9882
Butte	ID	43.607	-113.2407
Butte	ND	47.837	-100.6658
Butte	NE	42.913	-98.8474
Butte Creek Canyon	CA	39.7445	-121.7071
Butte Falls	OR	42.5414	-122.5691
Butte Meadows	CA	40.0853	-121.5427
Butte Valley	CA	39.6688	-121.6459
Butte des Morts	WI	44.1063	-88.6573
Butte-Silver Bow	MT	45.8962	-112.6601
Butterfield	MN	43.9587	-94.7941
Butterfield	MO	36.746	-93.904
Butterfield	TX	31.8426	-106.0822
Butterfield Park	NM	32.4052	-106.6457
Butternut	WI	46.0133	-90.4974
Butters	NC	34.5665	-78.8511
Butteville	OR	45.2524	-122.8345
Buttonwillow	CA	35.4092	-119.4407
Buttzville	NJ	40.8284	-75.0062
Buxton	NC	35.2533	-75.5383
Buxton	ND	47.6021	-97.0975
Buzzards Bay	MA	41.7542	-70.6163
Byars	OK	34.872	-97.0542
Byers	CO	39.7094	-104.2128
Byers	KS	37.7879	-98.8671
Byers	TX	34.0692	-98.1909
Byersville	NY	42.5839	-77.7915
Byesville	OH	39.9741	-81.5462
Byhalia	MS	34.8692	-89.69
Bylas	AZ	33.1277	-110.1149
Byng	OK	34.8657	-96.6678
Bynum	MT	47.9681	-112.3165
Bynum	TX	31.9691	-97.0031
Byram	CT	41.0011	-73.6541
Byram	MS	32.1921	-90.287
Byram Center	NJ	40.9322	-74.7126
Byrdstown	TN	36.5736	-85.1342
Byrnedale	PA	41.2927	-78.5023
Byrnes Mill	MO	38.439	-90.5736
Byromville	GA	32.2016	-83.9072
Byron	CA	37.8756	-121.6421
Byron	GA	32.6495	-83.748
Byron	IL	42.1218	-89.2668
Byron	MI	42.8207	-83.9499
Byron	MN	44.0381	-92.641
Byron	NE	40.0047	-97.7688
Byron	OK	36.9014	-98.2944
Byron	WY	44.7967	-108.5085
Byron Center	MI	42.8095	-85.7264
Bystrom	CA	37.6194	-120.9813
Búfalo	PR	18.4165	-66.575
C-Road	CA	39.7627	-120.5771
Caballo	NM	32.9806	-107.3075
Cabana Colony	FL	26.8554	-80.0865
Cabazon	CA	33.9127	-116.7828
Caberfae	MI	44.2492	-85.7256
Cabery	IL	40.9958	-88.2037
Cabin John	MD	38.974	-77.1638
Cable	IL	41.2797	-90.5058
Cable	WI	46.2011	-91.2937
Cabo Rojo	PR	18.0867	-67.1483
Cabool	MO	37.1265	-92.1032
Cabot	AR	34.9751	-92.0283
Cabot	VT	44.4068	-72.3167
Cabán	PR	18.445	-67.1363
Cacao	PR	18.452	-66.9563
Cache	OK	34.6276	-98.6195
Cache	UT	41.8287	-112.0057
Cactus	TX	36.0444	-102.008
Cactus Flats	AZ	32.7605	-109.7213
Cactus Forest	AZ	32.9578	-111.3169
Caddo	OK	34.1256	-96.2637
Caddo Gap	AR	34.4025	-93.6179
Caddo Mills	TX	33.0745	-96.2269
Caddo Valley	AR	34.1807	-93.0846
Cade	LA	30.0926	-91.8996
Cade Lakes	TX	30.5151	-96.7734
Cadillac	MI	44.2513	-85.414
Cadiz	IN	39.9509	-85.4869
Cadiz	KY	36.8615	-87.8172
Cadiz	OH	40.2566	-80.9926
Cadott	WI	44.9498	-91.1538
Cadwell	GA	32.3401	-83.0406
Cadyville	NY	44.6985	-73.6534
Caesars Head	SC	35.1071	-82.6184
Caguas	PR	18.2321	-66.039
Cahokia Heights	IL	38.5721	-90.1553
Cainsville	MO	40.4398	-93.7747
Cairnbrook	PA	40.1246	-78.8189
Cairo	GA	30.8792	-84.2055
Cairo	IL	37.0063	-89.1829
Cairo	MO	39.5112	-92.441
Cairo	NE	41.0048	-98.6006
Cairo	NY	42.3052	-74.0118
Cairo	OH	40.8308	-84.0845
Cairo	WV	39.2073	-81.1537
Cajah's Mountain	NC	35.8507	-81.5362
Cal-Nev-Ari	NV	35.2996	-114.8777
Calabasas	CA	34.1343	-118.6665
Calabash	NC	33.8926	-78.5573
Calais	ME	45.143	-67.2175
Calamus	IA	41.8264	-90.7597
Calcium	NY	44.0409	-75.8494
Calcutta	OH	40.6894	-80.5499
Caldwell	AR	35.0748	-90.8095
Caldwell	ID	43.6459	-116.6593
Caldwell	KS	37.0349	-97.6088
Caldwell	NJ	40.8392	-74.277
Caldwell	OH	39.7464	-81.513
Caldwell	TX	30.5313	-96.6989
Cale	AR	33.6279	-93.2328
Caledonia	IL	42.3686	-88.8939
Caledonia	MI	42.7947	-85.5171
Caledonia	MN	43.6341	-91.5004
Caledonia	MO	37.7648	-90.7724
Caledonia	MS	33.6836	-88.326
Caledonia	ND	47.4577	-96.8891
Caledonia	NY	42.9755	-77.8571
Caledonia	OH	40.6364	-82.9695
Caledonia	WI	42.7974	-87.8774
Calera	AL	33.1223	-86.7456
Calera	OK	33.9308	-96.4291
Calexico	CA	32.6849	-115.4947
Calhan	CO	39.0344	-104.2993
Calhoun	GA	34.4998	-84.9331
Calhoun	IL	38.6512	-88.044
Calhoun	KY	37.5403	-87.259
Calhoun	LA	32.5153	-92.3539
Calhoun	MO	38.4681	-93.6239
Calhoun	MS	33.8593	-89.3146
Calhoun	TN	35.3018	-84.7415
Calhoun Falls	SC	34.093	-82.5965
Calico Rock	AR	36.122	-92.1259
Caliente	NV	37.6458	-114.4929
Califon	NJ	40.7195	-74.8369
California	CA	35.1466	-117.8693
California	KY	38.9184	-84.2636
California	MD	38.2976	-76.4921
California	MO	38.6303	-92.5671
California	PA	40.0667	-79.912
California Hot Springs	CA	35.8876	-118.655
California Junction	IA	41.5602	-95.9948
California Pines	CA	41.4138	-120.6653
California Polytechnic State University	CA	35.307	-120.6673
Calimesa	CA	33.9874	-117.0542
Calio	ND	48.6238	-98.9384
Calion	AR	33.3284	-92.5402
Calipatria	CA	33.1687	-115.4856
Calistoga	CA	38.5814	-122.5827
Callaghan	VA	37.8098	-80.089
Callahan	FL	30.5654	-81.8319
Callao	MO	39.7624	-92.6233
Callaway	FL	30.1304	-85.5486
Callaway	MD	38.2339	-76.5289
Callaway	MN	46.9812	-95.9173
Callaway	NE	41.2914	-99.9203
Callender	CA	35.048	-120.5759
Callender	IA	42.3616	-94.2955
Callender Lake	TX	32.3632	-95.699
Callensburg	PA	41.1257	-79.5577
Callery	PA	40.7394	-80.038
Callicoon	NY	41.7659	-75.0579
Callimont	PA	39.8012	-78.9216
Callisburg	TX	33.6987	-97.0159
Calmar	IA	43.1811	-91.868
Caln	PA	39.9971	-75.7829
Calpella	CA	39.2337	-123.1938
Calpine	CA	39.6634	-120.4393
Calumet	IA	42.945	-95.5514
Calumet	IL	41.5965	-87.5386
Calumet	MI	47.2477	-88.4534
Calumet	MN	47.322	-93.2642
Calumet	OK	35.6014	-98.1248
Calumet	PA	40.2189	-79.4892
Calumet Park	IL	41.6657	-87.6577
Calvary	GA	30.7183	-84.3571
Calvert	AL	31.1499	-88.0215
Calvert	KY	37.0464	-88.3955
Calvert	TX	30.9791	-96.6715
Calvert Beach	MD	38.4728	-76.4897
Calverton	MD	39.0581	-76.9508
Calverton	NY	40.9199	-72.7734
Calverton	VA	38.6352	-77.6664
Calverton Park	MO	38.7652	-90.3116
Calvin	LA	31.9617	-92.7758
Calvin	ND	48.8518	-98.938
Calvin	OK	34.9664	-96.2499
Calwa	CA	36.7135	-119.7609
Calypso	NC	35.1546	-78.1044
Calzada	PR	18.0055	-66.5643
Camak	GA	33.4508	-82.6495
Camanche	CA	38.2665	-120.9866
Camanche	IA	41.7927	-90.2762
Camanche North Shore	CA	38.2442	-120.9539
Camano	WA	48.1525	-122.4621
Camargito	TX	26.3452	-98.7388
Camargo	IL	39.7994	-88.1684
Camargo	KY	37.9997	-83.8885
Camargo	OK	36.0179	-99.2885
Camarillo	CA	34.2218	-119.0322
Camas	MT	47.6179	-114.656
Camas	WA	45.6018	-122.4304
Cambalache	PR	18.3583	-65.8867
Cambria	CA	35.5521	-121.0841
Cambria	IL	37.7794	-89.1194
Cambria	MI	41.8151	-84.6606
Cambria	WI	43.5414	-89.1115
Cambrian Park	CA	37.2561	-121.9288
Cambridge	IA	41.9017	-93.5366
Cambridge	ID	44.5717	-116.6781
Cambridge	IL	41.2924	-90.1909
Cambridge	IN	39.8121	-85.1708
Cambridge	KS	37.3178	-96.6672
Cambridge	KY	38.2217	-85.617
Cambridge	MA	42.376	-71.1187
Cambridge	MD	38.5541	-76.0771
Cambridge	MN	45.5608	-93.2277
Cambridge	NE	40.2843	-100.1658
Cambridge	NY	43.028	-73.3813
Cambridge	OH	40.021	-81.5855
Cambridge	PA	40.081	-75.9435
Cambridge	VT	44.6373	-72.8814
Cambridge	WI	43.0066	-89.0214
Cambridge Springs	PA	41.802	-80.0598
Camden	AL	31.9985	-87.2889
Camden	AR	33.5677	-92.8491
Camden	DE	39.0992	-75.5569
Camden	IL	40.1528	-90.7733
Camden	IN	40.6099	-86.5393
Camden	ME	44.2138	-69.0685
Camden	MI	41.7549	-84.7562
Camden	MO	39.1991	-94.0234
Camden	NC	36.3252	-76.1692
Camden	NJ	39.9368	-75.1066
Camden	NY	43.3365	-75.7477
Camden	OH	39.6367	-84.6447
Camden	SC	34.2589	-80.6092
Camden	TN	36.0663	-88.1046
Camden Point	MO	39.4528	-94.7504
Camden-on-Gauley	WV	38.369	-80.5975
Camdenton	MO	38.0132	-92.7514
Cameron	AZ	35.8532	-111.4286
Cameron	IL	40.8875	-90.5164
Cameron	LA	29.7952	-93.2915
Cameron	MO	39.7445	-94.2323
Cameron	NC	35.3259	-79.2542
Cameron	OK	35.1375	-94.5393
Cameron	SC	33.558	-80.715
Cameron	TX	30.8608	-96.9762
Cameron	WI	45.4036	-91.7398
Cameron	WV	39.8303	-80.5701
Cameron Colony	SD	43.1878	-97.2627
Cameron Park	CA	38.674	-120.9883
Cameron Park	TX	25.9714	-97.4782
Camilla	GA	31.2341	-84.2096
Camillus	NY	43.0387	-76.3099
Camino	CA	38.7423	-120.6808
Camino Tassajara	CA	37.7909	-121.8851
Cammack	AR	34.7808	-92.345
Camp Barrett	VA	38.5186	-77.4377
Camp Croft	SC	34.9088	-81.8636
Camp Crook	SD	45.5501	-103.9749
Camp Dennison	OH	39.1938	-84.2903
Camp Douglas	WI	43.9197	-90.2697
Camp Hill	AL	32.7973	-85.6558
Camp Hill	PA	40.2422	-76.9274
Camp Nelson	CA	36.142	-118.6107
Camp Pendleton Mainside	CA	33.3072	-117.331
Camp Pendleton South	CA	33.2318	-117.392
Camp Point	IL	40.0364	-91.0641
Camp Sherman	OR	44.4493	-121.6496
Camp Springs	MD	38.8051	-76.9186
Camp Swift	TX	30.1881	-97.2932
Camp Three	MT	46.4533	-108.5741
Camp Verde	AZ	34.5694	-111.857
Camp Wood	TX	29.669	-100.0109
Campanilla	PR	18.4224	-66.2392
Campanillas	PR	18.4386	-66.216
Campbell	CA	37.2802	-121.9533
Campbell	FL	28.2593	-81.4508
Campbell	MN	46.0975	-96.4055
Campbell	MO	36.493	-90.0761
Campbell	NE	40.2963	-98.7315
Campbell	NY	42.235	-77.1937
Campbell	OH	41.078	-80.59
Campbell	TX	33.1476	-95.9549
Campbell Hill	IL	37.9308	-89.5514
Campbell Station	AR	35.6678	-91.2538
Campbell's Island	IL	41.5404	-90.4303
Campbellsburg	IN	38.6523	-86.2646
Campbellsburg	KY	38.5137	-85.2317
Campbellsport	WI	43.5975	-88.2806
Campbellsville	KY	37.3439	-85.3522
Campbellton	FL	30.9579	-85.4086
Campbelltown	PA	40.276	-76.5829
Campo	CA	32.641	-116.4745
Campo	CO	37.1047	-102.5788
Campo Bonito	AZ	32.5629	-110.6984
Campo Rico	PR	18.339	-65.8943
Campo Seco	CA	38.2207	-120.8591
Campo Verde	TX	26.3917	-98.914
Campobello	SC	35.1257	-82.1493
Campti	LA	31.898	-93.1164
Campton	KY	37.7352	-83.5472
Campton Hills	IL	41.9502	-88.417
Camptonville	CA	39.4521	-121.0487
Camptown	VA	36.6859	-76.8947
Campus	IL	41.0246	-88.3073
Camrose Colony	MT	48.3116	-111.6118
Camrose Colony	SD	44.9343	-98.2202
Camuy	PR	18.4826	-66.8474
Cana	VA	36.5806	-80.6679
Canaan	CT	42.0401	-73.3329
Canaan	IN	38.8654	-85.3008
Canaan	NH	43.6503	-72.016
Canaan	VT	45.0067	-71.5271
Canada Creek Ranch	MI	45.1729	-84.2099
Canadian	OK	35.174	-95.6494
Canadian	TX	35.9097	-100.3839
Canadian Lakes	MI	43.5806	-85.3034
Canadian Shores	OK	35.1729	-95.7421
Canadohta Lake	PA	41.8115	-79.8358
Canajoharie	NY	42.8991	-74.5679
Canal Fulton	OH	40.8923	-81.5879
Canal Lewisville	OH	40.2989	-81.8402
Canal Point	FL	26.8626	-80.6222
Canal Winchester	OH	39.8466	-82.8213
Canalou	MO	36.754	-89.6865
Canan Station	PA	40.4627	-78.432
Canandaigua	NY	42.889	-77.2803
Canaseraga	NY	42.4618	-77.7773
Canastota	NY	43.0841	-75.7555
Canby	CA	41.4523	-120.8883
Canby	MN	44.7161	-96.2698
Canby	OR	45.2651	-122.6884
Candelaria	PR	18.4064	-66.218
Candelaria Arenas	PR	18.4173	-66.2205
Candelero Abajo	PR	18.0942	-65.8165
Candelero Arriba	PR	18.1017	-65.8342
Candler-McAfee	GA	33.7262	-84.2709
Candlewick Lake	IL	42.3511	-88.8704
Candlewood Isle	CT	41.4885	-73.4533
Candlewood Knolls	CT	41.4791	-73.4636
Candlewood Lake	OH	40.6209	-82.7741
Candlewood Lake Club	CT	41.4931	-73.4368
Candlewood Orchards	CT	41.4716	-73.4373
Candlewood Shores	CT	41.4801	-73.438
Cando	ND	48.4872	-99.2025
Candor	NC	35.2964	-79.7325
Candor	NY	42.2284	-76.3367
Candy Kitchen	NM	34.9093	-108.4965
Cane Beds	AZ	36.9342	-112.9118
Cane Savannah	SC	33.8927	-80.442
Canehill	AR	35.9138	-94.3973
Caney	KS	37.0136	-95.9319
Caney	OK	35.8296	-94.84
Caney	TX	32.2096	-96.0381
Caney Ridge	OK	35.7639	-94.8828
Caneyville	KY	37.423	-86.4997
Canfield	OH	41.0296	-80.77
Canisteo	NY	42.2704	-77.6057
Canistota	SD	43.5978	-97.2926
Canjilon	NM	36.4837	-106.424
Cankton	LA	30.3455	-92.1131
Cannelburg	IN	38.6679	-86.9976
Cannelton	IN	37.9115	-86.7387
Cannon AFB	NM	34.3821	-103.3169
Cannon Ball	ND	46.3237	-100.6294
Cannon Beach	OR	45.8881	-123.9601
Cannon Falls	MN	44.5173	-92.8893
Cannondale	CT	41.2162	-73.4253
Cannonsburg	KY	38.3808	-82.6964
Cannonsburg	MI	43.0541	-85.4743
Cannonville	UT	37.5548	-112.0538
Canoe Creek	PA	40.4736	-78.279
Canon	GA	34.3417	-83.1118
Canonsburg	PA	40.2642	-80.1868
Canoochee	GA	32.6854	-82.1736
Canova	NM	36.1678	-105.9888
Canova	SD	43.8813	-97.504
Canovanillas	PR	18.3345	-65.904
Canterwood	WA	47.3765	-122.602
Canton	GA	34.2472	-84.4907
Canton	IL	40.5639	-90.0366
Canton	IN	38.6259	-86.035
Canton	KS	38.3859	-97.43
Canton	MN	43.5298	-91.93
Canton	MO	40.1299	-91.5258
Canton	MS	32.5984	-90.0322
Canton	NC	35.5389	-82.8486
Canton	NY	44.6	-75.1666
Canton	OH	40.8077	-81.3672
Canton	OK	36.055	-98.5884
Canton	PA	41.6571	-76.8527
Canton	SD	43.3031	-96.5856
Canton	TX	32.5542	-95.8635
Canton City (Hensel)	ND	48.688	-97.6661
Canton Valley	CT	41.8316	-72.8977
Cantrall	IL	39.9353	-89.6788
Cantril	IA	40.6429	-92.0684
Cantu Addition	TX	27.202	-98.1557
Cantua Creek	CA	36.5	-120.3164
Cantwell	AK	63.4114	-148.7496
Canute	OK	35.422	-99.2779
Canutillo	TX	31.9185	-106.6011
Canyon	OR	44.393	-118.9495
Canyon	TX	34.9903	-101.919
Canyon Creek	MT	46.8054	-112.2545
Canyon Creek	TX	32.391	-97.7394
Canyon Creek	WA	48.11	-121.9825
Canyon Day	AZ	33.7789	-110.0382
Canyon Lake	CA	33.6883	-117.2635
Canyon Lake	TX	29.8758	-98.2612
Canyondam	CA	40.1699	-121.077
Canyonville	OR	42.9273	-123.2789
Canóvanas	PR	18.3692	-65.9009
Capac	MI	43.0039	-82.9223
Cape Canaveral	FL	28.3932	-80.6048
Cape Carteret	NC	34.6943	-77.0602
Cape Charles	VA	37.2497	-76.0142
Cape Colony	NC	36.0196	-76.5828
Cape Coral	FL	26.6432	-81.9974
Cape Girardeau	MO	37.3094	-89.5584
Cape May	NJ	38.9411	-74.8984
Cape May Court House	NJ	39.0792	-74.8225
Cape May Point	NJ	38.9369	-74.9654
Cape Meares	OR	45.5267	-123.9518
Cape Neddick	ME	43.172	-70.6237
Cape Royale	TX	30.6534	-95.1306
Cape St. Claire	MD	39.0436	-76.4453
Cape Vincent	NY	44.1232	-76.3307
Capitan	NM	33.5392	-105.5982
Capitanejo	PR	18.0131	-66.5356
Capitol Heights	MD	38.8767	-76.9076
Capitol View	SC	33.9659	-80.9255
Capitola	CA	36.9761	-121.954
Capitola	FL	30.4424	-84.0792
Capon Bridge	WV	39.302	-78.4328
Capron	IL	42.3988	-88.7387
Capron	OK	36.8967	-98.5776
Capron	VA	36.7093	-77.2013
Captain Cook	HI	19.4995	-155.8937
Captains Cove	VA	37.9963	-75.4259
Captiva	FL	26.4976	-82.1872
Captree	NY	40.6461	-73.2571
Capulin	CO	37.2819	-106.1049
Capulin	NM	36.7465	-104.0021
Caputa	SD	43.996	-102.9846
Caraway	AR	35.7602	-90.3221
Carbon	IA	41.0498	-94.8246
Carbon	IN	39.5992	-87.1077
Carbon	TX	32.2684	-98.8272
Carbon Cliff	IL	41.4981	-90.3917
Carbon Hill	AL	33.895	-87.5221
Carbon Hill	IL	41.2969	-88.2999
Carbon Hill	OH	39.5021	-82.2427
Carbonado	WA	47.0823	-122.0518
Carbonate	CO	39.7465	-107.3401
Carbondale	CO	39.3956	-107.215
Carbondale	IL	37.7221	-89.2237
Carbondale	KS	38.8218	-95.6932
Carbondale	PA	41.5714	-75.5048
Carbonville	UT	39.6269	-110.8333
Cardiff	AL	33.6473	-86.9306
Cardington	OH	40.498	-82.8936
Cardwell	MO	36.0475	-90.2909
Cardwell	MT	45.8651	-111.9642
Carefree	AZ	33.8232	-111.9133
Carencro	LA	30.3126	-92.0387
Carey	ID	43.312	-113.941
Carey	OH	40.9458	-83.3861
Caribou	CA	40.0732	-121.1657
Caribou	ME	46.8365	-67.9361
Carl	GA	34.003	-83.814
Carl Junction	MO	37.1642	-94.5427
Carl's Corner	TX	32.0839	-97.0532
Carle Place	NY	40.7499	-73.6124
Carleton	MI	42.0572	-83.3898
Carleton	NE	40.3033	-97.6836
Carlin	NV	40.719	-116.108
Carlinville	IL	39.2775	-89.8761
Carlisle	AR	34.7954	-91.7405
Carlisle	IA	41.5136	-93.4968
Carlisle	IN	38.9608	-87.4014
Carlisle	KY	38.3158	-84.0334
Carlisle	OH	39.579	-84.321
Carlisle	OK	35.5069	-95.0322
Carlisle	PA	40.2	-77.2041
Carlisle	SC	34.592	-81.4645
Carlisle Barracks	PA	40.2098	-77.1727
Carlisle-Rockledge	AL	34.1145	-86.1241
Carlls Corner	NJ	39.4659	-75.2036
Carlock	IL	40.5836	-89.1288
Carlos	MD	39.6237	-78.9567
Carlos	MN	45.9735	-95.2923
Carlsbad	CA	33.1293	-117.2842
Carlsbad	NM	32.4008	-104.241
Carlsbad	TX	31.6112	-100.6406
Carlsborg	WA	48.0842	-123.1697
Carlstadt	NJ	40.8264	-74.0623
Carlton	AL	31.3486	-87.8357
Carlton	GA	34.041	-83.0422
Carlton	KS	38.6867	-97.2932
Carlton	MN	46.6558	-92.4304
Carlton	MT	46.6912	-114.0624
Carlton	OR	45.2945	-123.1754
Carlton	TX	31.9197	-98.1714
Carlton Landing	OK	35.2117	-95.557
Carlyle	IL	38.6223	-89.3754
Carlyss	LA	30.1767	-93.3696
Carman	IL	40.7362	-91.0617
Carmel	IN	39.9655	-86.1484
Carmel	NY	41.403	-73.685
Carmel Valley	CA	36.5006	-121.7318
Carmel-by-the-Sea	CA	36.5529	-121.9219
Carmen	OK	36.5791	-98.4579
Carmet	CA	38.3745	-123.0719
Carmi	IL	38.0862	-88.1721
Carmichael	CA	38.6308	-121.3256
Carmichaels	PA	39.8976	-79.975
Carmine	TX	30.1485	-96.6907
Carnation	WA	47.6442	-121.9007
Carnegie	OK	35.1027	-98.5996
Carnegie	PA	40.408	-80.086
Carnelian Bay	CA	39.2352	-120.0782
Carnesville	GA	34.3753	-83.2275
Carney	MD	39.4049	-76.5227
Carney	MI	45.5935	-87.5547
Carney	OK	35.8059	-97.0155
Carneys Point	NJ	39.7053	-75.468
Carnot-Moon	PA	40.5187	-80.2177
Carnuel	NM	35.0612	-106.4572
Caro	MI	43.4893	-83.4017
Caroga Lake	NY	43.134	-74.4814
Carol Stream	IL	41.9203	-88.1332
Caroleen	NC	35.2811	-81.7914
Carolina	AL	31.2341	-86.521
Carolina	PR	18.4121	-65.9798
Carolina	RI	41.4594	-71.6542
Carolina	WV	39.4794	-80.2723
Carolina Beach	NC	34.0419	-77.8998
Carolina Forest	SC	33.7664	-78.9135
Carolina Meadows	NC	35.8597	-79.0179
Carolina Shores	NC	33.9079	-78.5731
Caroline	WI	44.7232	-88.8986
Carp Lake	MI	45.6969	-84.7503
Carpendale	WV	39.6277	-78.7897
Carpenter	IA	43.4151	-93.0172
Carpenter	WY	41.0456	-104.3644
Carpentersville	IL	42.1227	-88.2939
Carpinteria	CA	34.3852	-119.5008
Carpio	ND	48.4434	-101.7163
Carrabelle	FL	29.8544	-84.6679
Carrboro	NC	35.9262	-79.087
Carrick	CA	41.4467	-122.3635
Carrier	OK	36.4786	-98.0172
Carrier Mills	IL	37.6886	-88.629
Carrington	ND	47.4529	-99.131
Carrizales	PR	18.4811	-66.7879
Carrizo	AZ	33.9794	-110.3311
Carrizo Hill	TX	28.505	-99.8311
Carrizo Springs	TX	28.5258	-99.8593
Carrizozo	NM	33.6433	-105.8411
Carroll	IA	42.0703	-94.8643
Carroll	NE	42.2758	-97.1909
Carroll	OH	39.8026	-82.7062
Carroll Valley	PA	39.7502	-77.3869
Carrollton	AL	33.2619	-88.0951
Carrollton	GA	33.5817	-85.084
Carrollton	IL	39.2945	-90.4069
Carrollton	IN	39.7055	-85.8199
Carrollton	KY	38.6796	-85.1658
Carrollton	MO	39.3636	-93.4951
Carrollton	MS	33.5056	-89.9218
Carrollton	OH	40.5787	-81.0908
Carrollton	TX	32.9894	-96.8999
Carrollton	VA	36.9406	-76.5211
Carrolltown	PA	40.6045	-78.707
Carrollwood	FL	28.0582	-82.5158
Carrsville	KY	37.398	-88.3754
Carrsville	VA	36.7041	-76.8391
Carson	CA	33.8404	-118.2496
Carson	IA	41.2357	-95.4198
Carson	MI	43.1815	-84.8452
Carson	ND	46.4223	-101.5706
Carson	NV	39.1531	-119.7474
Carson	WA	45.7348	-121.8262
Carson Valley	PA	40.4491	-78.4486
Carsonville	MI	43.4257	-82.673
Cartago	CA	36.3052	-118.0272
Carter	MT	47.7778	-110.9328
Carter	OK	35.2169	-99.5036
Carter	TX	32.9179	-97.7397
Carter	WY	41.4404	-110.4303
Carter Lake	IA	41.2885	-95.9169
Carter Springs	NV	38.8619	-119.6411
Carteret	NJ	40.5838	-74.2275
Cartersburg	IN	39.6988	-86.4664
Cartersville	GA	34.1646	-84.8017
Carterville	IL	37.7628	-89.0845
Carterville	MO	37.1466	-94.4388
Carthage	AR	34.0726	-92.5553
Carthage	IL	40.4143	-91.1281
Carthage	IN	39.7368	-85.5714
Carthage	MO	37.1506	-94.3279
Carthage	MS	32.7442	-89.5335
Carthage	NC	35.3223	-79.4109
Carthage	NY	43.9829	-75.603
Carthage	SD	44.1648	-97.7203
Carthage	TN	36.2566	-85.9429
Carthage	TX	32.152	-94.3371
Cartwright	OK	33.8554	-96.557
Caruthers	CA	36.5399	-119.845
Caruthersville	MO	36.1813	-89.6669
Carver	MN	44.7615	-93.6325
Cary	IL	42.2121	-88.2496
Cary	MS	32.8056	-90.9246
Cary	NC	35.7813	-78.8234
Carytown	MO	37.2615	-94.3345
Caryville	FL	30.7752	-85.8119
Caryville	TN	36.3117	-84.1997
Casa	AR	35.025	-93.0455
Casa Blanca	AZ	33.1155	-111.9081
Casa Blanca	TX	26.2976	-98.6103
Casa Colorada	NM	34.5509	-106.7399
Casa Conejo	CA	34.1847	-118.9445
Casa Grande	AZ	32.9069	-111.7635
Casa Loma	CA	35.3432	-118.9987
Casa de Oro-Mount Helix	CA	32.764	-116.9688
Casanova	PA	40.9556	-78.1585
Casar	NC	35.5127	-81.6168
Casas	TX	26.4753	-98.9333
Casas Adobes	AZ	32.3418	-111.0116
Casas Adobes	NM	32.8094	-107.939
Cascade	IA	42.3018	-91.0047
Cascade	ID	44.5088	-116.0436
Cascade	MT	47.2771	-111.703
Cascade	WI	43.6615	-88.0088
Cascade Colony	MT	47.441	-111.8178
Cascade Locks	OR	45.676	-121.8687
Cascade Valley	WA	47.141	-119.3283
Cascade-Chipita Park	CO	38.9474	-104.9981
Cascades	VA	39.0475	-77.3868
Cascadia	OR	44.393	-122.5026
Casco	ME	44.0017	-70.5328
Casco	WI	44.5552	-87.6203
Caseville	MI	43.9416	-83.2753
Casey	IA	41.5075	-94.5214
Casey	IL	39.3054	-87.9853
Caseyville	IL	38.629	-90.0345
Cash	AR	35.8012	-90.9316
Cash	SC	34.6196	-79.8895
Cashiers	NC	35.1079	-83.098
Cashion	OK	35.8009	-97.6757
Cashion Community	TX	34.0365	-98.5081
Cashmere	WA	47.5181	-120.467
Cashton	WI	43.7412	-90.7866
Cashtown	PA	39.8844	-77.3507
Casmalia	CA	34.8378	-120.531
Casnovia	MI	43.232	-85.7875
Caspar	CA	39.3631	-123.8042
Casper	WY	42.8421	-106.3213
Casper Mountain	WY	42.7416	-106.3081
Caspian	MI	46.0653	-88.6266
Cass	IN	39.0876	-87.2773
Cass	MI	43.6003	-83.1765
Cass	WV	38.397	-79.9199
Cass Lake	MN	47.3797	-94.5994
Cassadaga	NY	42.3416	-79.317
Cassandra	PA	40.4086	-78.6407
Cassel	CA	40.925	-121.5485
Casselberry	FL	28.6612	-81.3219
Casselman	PA	39.8854	-79.2107
Casselton	ND	46.8964	-97.2126
Cassoday	KS	38.0387	-96.6387
Cassopolis	MI	41.9125	-86.0082
Casstown	OH	40.0528	-84.1285
Cassville	IN	40.5561	-86.1296
Cassville	MO	36.6783	-93.8681
Cassville	PA	40.2928	-78.0272
Cassville	WI	42.7152	-90.9891
Cassville	WV	39.6815	-80.0655
Castaic	CA	34.4774	-118.6327
Castalia	IA	43.1126	-91.6769
Castalia	NC	36.0823	-78.0576
Castalia	OH	41.4042	-82.8016
Castalian Springs	TN	36.4012	-86.3068
Castana	IA	42.0734	-95.9104
Castanea	PA	41.1171	-77.427
Castella	CA	41.1772	-122.2872
Castile	NY	42.6311	-78.0526
Castine	ME	44.394	-68.806
Castine	OH	39.931	-84.6247
Castle	OK	35.4681	-96.3916
Castle Dale	UT	39.2217	-111.0227
Castle Hayne	NC	34.3555	-77.9099
Castle Hill	CA	37.8747	-122.0586
Castle Hills	TX	29.5247	-98.5191
Castle Pines	CO	39.4625	-104.8706
Castle Point	MO	38.7568	-90.2485
Castle Rock	CO	39.3762	-104.8529
Castle Rock	WA	46.2719	-122.9039
Castle Shannon	PA	40.3664	-80.0195
Castle Valley	UT	38.6321	-109.396
Castleberry	AL	31.2997	-87.0291
Castleford	ID	42.5206	-114.8718
Castleton	VT	43.6054	-73.1848
Castleton Four Corners	VT	43.612	-73.2106
Castleton-on-Hudson	NY	42.5366	-73.7479
Castlewood	SD	44.7242	-97.0309
Castlewood	VA	36.8801	-82.2953
Castor	LA	32.2549	-93.166
Castorland	NY	43.8862	-75.5165
Castro Valley	CA	37.7083	-122.0628
Castroville	CA	36.7648	-121.7534
Castroville	TX	29.3599	-98.8547
Caswell Beach	NC	33.9059	-78.0487
Catahoula	LA	30.212	-91.7196
Catalina	AZ	32.4848	-110.8997
Catalina Foothills	AZ	32.3019	-110.8848
Catalpa Canyon	NM	35.4942	-108.7206
Cataract	WI	44.0867	-90.8384
Catarina	TX	28.3502	-99.6153
Catasauqua	PA	40.6538	-75.461
Cataula	GA	32.665	-84.8652
Catawba	NC	35.7076	-81.0695
Catawba	OH	39.9996	-83.6219
Catawba	SC	34.8396	-80.8999
Catawba	WI	45.5371	-90.5335
Catawissa	PA	40.9531	-76.4599
Cataño	PR	18.4381	-66.1388
Cateechee	SC	34.7666	-82.7788
Cates	IN	39.9973	-87.3383
Catharine	KS	38.9302	-99.2144
Cathay	ND	47.5539	-99.4113
Cathcart	WA	47.8526	-122.1058
Cathedral	CA	33.8355	-116.4631
Cathedral	CO	38.0836	-107.0307
Catherine	AL	32.1862	-87.47
Catherine	CO	39.4038	-107.145
Catheys Valley	CA	37.4277	-120.096
Cathlamet	WA	46.2058	-123.384
Catlett	VA	38.6564	-77.6289
Catlettsburg	KY	38.417	-82.603
Catlin	IL	40.068	-87.7084
Cato	NY	43.1656	-76.5675
Catonsville	MD	39.2645	-76.7417
Catoosa	OK	36.1803	-95.7703
Catron	MO	36.611	-89.706
Cats Bridge	VA	37.5477	-75.7833
Catskill	NY	42.2149	-73.8587
Cattaraugus	NY	42.3298	-78.8675
Cattle Creek	CO	39.4666	-107.2599
Caulksville	AR	35.3018	-93.8678
Causey	NM	33.8667	-103.1252
Cavalero	WA	47.975	-122.077
Cavalier	ND	48.794	-97.6226
Cave	AR	35.9482	-91.5468
Cave	KY	37.1395	-85.9644
Cave	MO	39.0236	-91.0419
Cave Creek	AZ	33.8362	-111.9821
Cave Junction	OR	42.1667	-123.6481
Cave Spring	GA	34.1086	-85.3397
Cave Spring	OK	35.7282	-94.7581
Cave Spring	VA	37.2269	-80.0069
Cave Springs	AR	36.2684	-94.2195
Cave-In-Rock	IL	37.471	-88.1658
Cavendish	VT	43.3854	-72.6079
Cavetown	MD	39.6427	-77.5932
Cavour	SD	44.3693	-98.0421
Cawker	KS	39.5095	-98.4331
Cawood	KY	36.7916	-83.2325
Cayce	KY	36.5592	-89.0343
Cayce	SC	33.9505	-81.0398
Cayey	PR	18.1153	-66.1629
Cayuco	PR	18.2923	-66.7348
Cayucos	CA	35.4396	-120.8898
Cayuga	IN	39.9473	-87.4646
Cayuga	ND	46.0761	-97.3845
Cayuga	NY	42.9195	-76.728
Cayuga	OK	36.6374	-94.6517
Cayuga Heights	NY	42.4677	-76.4884
Cayuse	OR	45.6765	-118.5735
Cazadero	CA	38.5278	-123.1098
Cazenovia	NY	42.9279	-75.8513
Cazenovia	WI	43.5253	-90.204
Cañada de los Alamos	NM	35.5927	-105.8598
Caño Martin Peña	PR	18.4304	-66.0501
Cañon	CO	38.4419	-105.2209
Cañon	NM	35.6718	-106.7527
Cañoncito	NM	35.5352	-105.8389
Cañones	NM	36.1764	-106.4194
Cearfoss	MD	39.6991	-77.7763
Cecil	GA	31.0466	-83.3909
Cecil	OH	41.2191	-84.6016
Cecil	WI	44.8114	-88.4493
Cecil-Bishop	PA	40.3185	-80.1919
Cecilia	KY	37.6617	-85.9488
Cecilia	LA	30.3364	-91.8479
Cecilton	MD	39.4048	-75.8674
Cedar	KS	39.6571	-98.9402
Cedar	MI	44.8467	-85.7941
Cedar	UT	37.6838	-113.0955
Cedar Bluff	AL	34.2214	-85.5886
Cedar Bluff	VA	37.087	-81.7637
Cedar Bluffs	NE	41.3971	-96.6098
Cedar Creek	AZ	33.8914	-110.1957
Cedar Creek	NE	41.0445	-96.1004
Cedar Creek	TX	30.0823	-97.5111
Cedar Crest	MA	42.0764	-70.6614
Cedar Crest	NM	35.1147	-106.3801
Cedar Crest	OK	36.1232	-95.1731
Cedar Crest	PA	40.3966	-77.8857
Cedar Falls	IA	42.5191	-92.454
Cedar Flat	CA	39.2069	-120.0949
Cedar Fort	UT	40.3414	-112.1086
Cedar Glen Lakes	NJ	39.9537	-74.4003
Cedar Glen West	NJ	40.038	-74.2858
Cedar Grove	FL	30.181	-85.6267
Cedar Grove	IN	39.3559	-84.9371
Cedar Grove	NM	35.1772	-106.1669
Cedar Grove	WI	43.5682	-87.823
Cedar Grove	WV	38.2224	-81.4379
Cedar Grove Colony	SD	43.5316	-98.8064
Cedar Heights	MD	38.9037	-76.9059
Cedar Highlands	UT	37.6358	-113.041
Cedar Hill	MO	38.3575	-90.641
Cedar Hill	NM	36.946	-107.8835
Cedar Hill	TN	36.5512	-87.0013
Cedar Hill	TX	32.5843	-96.9589
Cedar Hill Lakes	MO	38.3303	-90.6575
Cedar Hills	OR	45.5044	-122.8066
Cedar Hills	UT	40.412	-111.7543
Cedar Key	FL	29.1503	-83.0374
Cedar Knolls	NJ	40.8189	-74.4552
Cedar Lake	IN	41.3723	-87.442
Cedar Lake	OK	35.427	-98.193
Cedar Mill	OR	45.5355	-122.8006
Cedar Mills	MN	44.9429	-94.5201
Cedar Park	TX	30.5102	-97.8186
Cedar Point	IL	41.2651	-89.126
Cedar Point	KS	38.26	-96.8237
Cedar Point	NC	34.6858	-77.0815
Cedar Point	TX	30.8013	-95.0787
Cedar Rapids	IA	41.9659	-91.6789
Cedar Rapids	NE	41.5589	-98.1493
Cedar Ridge	CA	38.0657	-120.2739
Cedar Rock	NC	35.9435	-81.4584
Cedar Slope	CA	36.1455	-118.5789
Cedar Springs	GA	31.1873	-85.0324
Cedar Springs	MI	43.2204	-85.5544
Cedar Vale	KS	37.1051	-96.5026
Cedar Valley	OK	35.8729	-97.5005
Cedarburg	WI	43.2999	-87.9884
Cedaredge	CO	38.8941	-107.9255
Cedarhurst	NY	40.6252	-73.7278
Cedartown	GA	34.0217	-85.2475
Cedarville	AR	35.584	-94.3619
Cedarville	CA	41.5287	-120.1744
Cedarville	IL	42.3757	-89.6363
Cedarville	MD	38.6569	-76.822
Cedarville	NJ	39.3386	-75.2145
Cedarville	OH	39.7484	-83.8122
Cedro	NM	35.0181	-106.3508
Ceex Haci	WI	44.2818	-89.965
Ceiba	PR	18.265	-65.6488
Celada	PR	18.2667	-65.9625
Celebration	FL	28.3103	-81.5511
Celeryville	OH	41.0287	-82.7273
Celeste	TX	33.2897	-96.1945
Celestine	IN	38.3865	-86.7732
Celina	OH	40.5555	-84.5614
Celina	TN	36.5476	-85.5038
Celina	TX	33.3262	-96.7949
Celoron	NY	42.1052	-79.2777
Cement	MI	42.0684	-84.3276
Cement	OK	34.9362	-98.1363
Cementon	NY	42.1357	-73.9193
Cementon	PA	40.6875	-75.5178
Centenary	IN	39.6591	-87.4714
Centenary	SC	34.0257	-79.3524
Centennial	CO	39.5909	-104.8638
Centennial	WY	41.3068	-106.1376
Centennial Park	AZ	36.9538	-112.9813
Center	CO	37.7512	-106.1106
Center	IN	40.4368	-86.0596
Center	MN	45.3938	-92.8142
Center	MO	39.5094	-91.5293
Center	ND	47.1149	-101.2977
Center	NE	42.609	-97.8762
Center	TX	31.7931	-94.1803
Center Hill	FL	28.622	-82.015
Center Junction	IA	42.1141	-91.0903
Center Line	MI	42.4806	-83.0274
Center Moriches	NY	40.7993	-72.7965
Center Ossipee	NH	43.7542	-71.1508
Center Point	AL	33.6439	-86.6846
Center Point	AR	34.0318	-93.9512
Center Point	IA	42.1846	-91.7799
Center Point	IN	39.4158	-87.0756
Center Point	LA	31.2524	-92.21
Center Point	NM	36.871	-107.9554
Center Point	TX	29.9346	-99.0478
Center Ridge	AR	35.3807	-92.5756
Center Sandwich	NH	43.812	-71.4414
Centerburg	OH	40.3037	-82.6978
Centereach	NY	40.8681	-73.0821
Centerfield	UT	39.1275	-111.8184
Centerport	NY	40.9024	-73.3714
Centerport	PA	40.4859	-76.0044
Centerton	AR	36.3551	-94.2977
Centerton	IN	39.5161	-86.3957
Centertown	KY	37.4178	-86.996
Centertown	MO	38.618	-92.409
Centertown	TN	35.7251	-85.9197
Centerview	MO	38.746	-93.8443
Centerville	AR	35.1157	-93.1715
Centerville	CA	36.7361	-119.496
Centerville	GA	32.6365	-83.6857
Centerville	IA	40.7298	-92.872
Centerville	IN	39.822	-84.9993
Centerville	KS	38.2296	-95.0157
Centerville	LA	29.7563	-91.4256
Centerville	MN	45.1675	-93.0552
Centerville	MO	37.4367	-90.9597
Centerville	MT	47.3845	-111.1432
Centerville	NC	36.188	-78.1144
Centerville	OH	39.6343	-84.1457
Centerville	PA	40.0325	-79.9595
Centerville	SC	34.5283	-82.7167
Centerville	SD	43.1165	-96.9595
Centerville	TN	35.8262	-87.4383
Centerville	TX	31.2583	-95.9794
Centerville	UT	40.9263	-111.8833
Centerville	WA	45.754	-120.9081
Centerville (Thurman)	OH	38.8979	-82.4458
Centrahoma	OK	34.6104	-96.3437
Central	AK	65.5091	-144.6205
Central	AR	35.3364	-94.238
Central	AZ	32.8692	-109.7908
Central	CO	39.7928	-105.5143
Central	IA	42.2014	-91.523
Central	IL	38.5485	-89.1283
Central	KY	37.2968	-87.129
Central	LA	30.5593	-91.0355
Central	NE	41.113	-98.0003
Central	PA	40.1096	-78.8043
Central	SC	34.7234	-82.7747
Central	SD	44.3686	-103.7705
Central	TN	36.3338	-82.2969
Central	UT	37.415	-113.6262
Central Aguirre	PR	17.9567	-66.2283
Central Bridge	NY	42.7127	-74.3495
Central Falls	RI	41.8901	-71.3935
Central Garage	VA	37.7473	-77.1251
Central Gardens	TX	29.988	-94.0217
Central Heights-Midland	AZ	33.4002	-110.8152
Central High	OK	34.6143	-98.0886
Central Islip	NY	40.7836	-73.1945
Central Lake	MI	45.0698	-85.2632
Central Pacolet	SC	34.9096	-81.7528
Central Park	WA	46.9718	-123.7023
Central Point	OR	42.3764	-122.9107
Central Square	NY	43.286	-76.1419
Central Valley	UT	38.6993	-112.0967
Centralhatchee	GA	33.3689	-85.1037
Centralia	IA	42.4723	-90.8362
Centralia	IL	38.5221	-89.1235
Centralia	KS	39.7244	-96.131
Centralia	MO	39.2108	-92.1343
Centralia	PA	40.8045	-76.344
Centralia	WA	46.7221	-122.9709
Centre	AL	34.1531	-85.6717
Centre Grove	NJ	39.3609	-75.1365
Centre Hall	PA	40.8447	-77.6851
Centre Island	NY	40.8985	-73.5219
Centreville	AL	32.959	-87.132
Centreville	MD	39.0423	-76.0625
Centreville	MI	41.9208	-85.5259
Centreville	MS	31.087	-91.0654
Centreville	VA	38.8406	-77.4385
Centropolis	KS	38.7195	-95.3494
Centuria	WI	45.4487	-92.5579
Century	FL	30.9773	-87.2647
Century	WV	39.1003	-80.1881
Ceredo	WV	38.3957	-82.5484
Ceres	CA	37.5988	-120.9681
Ceresco	NE	41.0577	-96.6457
Cerrillos Hoyos	PR	18.0655	-66.5689
Cerritos	CA	33.8677	-118.0695
Cerro Gordo	IL	39.8892	-88.7345
Cerro Gordo	NC	34.3226	-78.9287
Cerulean	KY	36.9514	-87.7145
Cetronia	PA	40.5857	-75.5438
Ceylon	MN	43.5328	-94.6307
Chackbay	LA	29.8585	-90.807
Chacra	CO	39.5784	-107.4549
Chadbourn	NC	34.3252	-78.825
Chadds Ford	PA	39.8759	-75.6082
Chadron	NE	42.826	-103.0025
Chadwick	IL	42.0142	-89.8884
Chadwicks	NY	43.0291	-75.271
Chaffee	MO	37.1812	-89.6612
Chagrin Falls	OH	41.431	-81.389
Chain Lake	WA	47.9023	-121.9871
Chain O' Lakes	WI	44.332	-89.1628
Chain of Rocks	MO	38.915	-90.8023
Chain-O-Lakes	IN	41.7071	-86.3883
Chain-O-Lakes	MO	36.5342	-93.7242
Chaires	FL	30.4442	-84.132
Chalco	NE	41.1824	-96.1354
Chalfant	CA	37.4921	-118.3904
Chalfant	PA	40.4101	-79.8386
Chalfont	PA	40.289	-75.2096
Chalkhill	PA	39.8478	-79.6182
Chalkyitsik	AK	66.6468	-143.7893
Challenge-Brownsville	CA	39.4646	-121.2632
Challis	ID	44.5058	-114.2283
Chalmers	IN	40.6625	-86.8677
Chalmette	LA	29.944	-89.966
Chalybeate	MS	34.9327	-88.8705
Chama	NM	36.8901	-106.5842
Chamberino	NM	32.0364	-106.6776
Chamberlain	SD	43.7987	-99.3296
Chamberlayne	VA	37.6274	-77.4282
Chambers	NE	42.2047	-98.7486
Chambersburg	PA	39.9314	-77.6556
Chamblee	GA	33.8811	-84.3017
Chamisal	NM	36.1725	-105.746
Chamita	NM	36.0693	-106.0938
Chamizal	NM	34.2183	-106.9151
Chamois	MO	38.6738	-91.773
Champ	MO	38.745	-90.4535
Champaign	IL	40.1141	-88.2746
Champion	NE	40.4709	-101.7449
Champion Heights	OH	41.3031	-80.8514
Champlain	NY	44.9883	-73.4324
Champlin	MN	45.1729	-93.3868
Chance	MD	38.178	-75.9388
Chance	OK	36.0675	-94.6463
Chancellor	SD	43.3718	-96.9873
Chandler	AZ	33.2828	-111.8518
Chandler	IN	38.0373	-87.3741
Chandler	MN	43.9306	-95.9512
Chandler	OK	35.7128	-96.8362
Chandler	TX	32.3069	-95.4737
Chandlerville	IL	40.047	-90.1513
Chanhassen	MN	44.8543	-93.5624
Channahon	IL	41.4253	-88.2666
Channel Islands Beach	CA	34.169	-119.2285
Channel Lake	IL	42.4827	-88.1471
Channelview	TX	29.793	-95.1145
Channing	TX	35.6819	-102.3322
Chantilly	VA	38.8892	-77.4421
Chanute	KS	37.6697	-95.4642
Chaparral	NM	32.0443	-106.4061
Chaparrito	TX	26.3408	-98.7354
Chapel Hill	NC	35.9283	-79.0414
Chapel Hill	TN	35.628	-86.6969
Chapeno	TX	26.5509	-99.1339
Chapin	IA	42.8353	-93.222
Chapin	IL	39.7669	-90.4027
Chapin	SC	34.1653	-81.3393
Chaplin	KY	37.8991	-85.221
Chapman	KS	38.9744	-97.0233
Chapman	NE	41.0233	-98.1594
Chapman	PA	40.76	-75.4006
Chapmanville	WV	37.9709	-82.0204
Chappaqua	NY	41.1559	-73.7683
Chappell	NE	41.0913	-102.4699
Charco	AZ	32.2473	-112.6001
Chardon	OH	41.5793	-81.2091
Charenton	LA	29.8671	-91.54
Chariton	IA	41.0174	-93.3096
Charlack	MO	38.7029	-90.3427
Charleroi	PA	40.1379	-79.8998
Charles	IA	43.0648	-92.6745
Charles	VA	37.3483	-77.063
Charles	WV	39.264	-77.8813
Charleston	AR	35.2945	-94.0483
Charleston	IL	39.4838	-88.1779
Charleston	MO	36.9169	-89.3339
Charleston	MS	34.0077	-90.0552
Charleston	SC	32.828	-79.9729
Charleston	TN	35.2857	-84.7608
Charleston	UT	40.4673	-111.4595
Charleston	WV	38.3487	-81.6323
Charleston Park	FL	26.7055	-81.5807
Charleston View	CA	35.9646	-115.8972
Charlestown	IN	38.4298	-85.6704
Charlestown	MD	39.5821	-75.9867
Charlestown	NH	43.2355	-72.4225
Charlestown	RI	41.3781	-71.6266
Charlevoix	MI	45.3138	-85.2556
Charlo	MT	47.4428	-114.1722
Charlos Heights	MT	46.1345	-114.1885
Charlotte	IA	41.9622	-90.4683
Charlotte	MI	42.5662	-84.8318
Charlotte	NC	35.209	-80.831
Charlotte	TN	36.1861	-87.3389
Charlotte	TX	28.8593	-98.7006
Charlotte Court House	VA	37.0562	-78.6377
Charlotte Hall	MD	38.4682	-76.7826
Charlotte Harbor	FL	26.9615	-82.0593
Charlotte Park	FL	26.9044	-82.049
Charlottesville	IN	39.7909	-85.6119
Charlottesville	VA	38.0377	-78.4854
Charlottsville	PA	40.6457	-78.2754
Charlton	MD	39.6344	-77.8944
Charlton Heights	WV	38.1265	-81.2352
Charmwood	MO	38.281	-91.0968
Charter Oak	CA	34.1025	-117.8563
Charter Oak	IA	42.0678	-95.5895
Chase	AK	62.4182	-149.9362
Chase	KS	38.3553	-98.3487
Chase	PA	41.2806	-75.9644
Chase	VA	36.7998	-78.461
Chase Crossing	VA	37.7603	-75.6657
Chaseburg	WI	43.6611	-91.0959
Chaska	MN	44.8164	-93.61
Chassell	MI	47.0361	-88.5307
Chataignier	LA	30.5696	-92.3168
Chateaugay	NY	44.9266	-74.0804
Chatfield	MN	43.8445	-92.1829
Chatfield	OH	40.9512	-82.942
Chatham	IL	39.6745	-89.6933
Chatham	LA	32.3092	-92.4514
Chatham	MA	41.6739	-69.963
Chatham	MI	46.3441	-86.9313
Chatham	NJ	40.7407	-74.3845
Chatham	NY	42.3618	-73.5979
Chatham	VA	36.8119	-79.4001
Chatmoss	VA	36.6767	-79.8084
Chatom	AL	31.4691	-88.246
Chatsworth	GA	34.7811	-84.7825
Chatsworth	IA	42.9163	-96.5145
Chatsworth	IL	40.7214	-88.2996
Chattahoochee	FL	30.6983	-84.8306
Chattahoochee Hills	GA	33.5811	-84.7459
Chattanooga	OK	34.4239	-98.654
Chattanooga	TN	35.066	-85.2484
Chattanooga Valley	GA	34.9241	-85.3431
Chattaroy	WV	37.7062	-82.2737
Chaumont	NY	44.0684	-76.1327
Chauncey	GA	32.1118	-83.068
Chauncey	OH	39.4005	-82.1266
Chauncey	WV	37.7636	-81.979
Chautauqua	KS	37.0239	-96.1771
Chautauqua	NY	42.2101	-79.469
Chauvin	LA	29.4453	-90.5936
Chazy	NY	44.8909	-73.4292
Cheat Lake	WV	39.6636	-79.8481
Chebanse	IL	41.0059	-87.9097
Cheboygan	MI	45.6419	-84.4688
Checotah	OK	35.4824	-95.5228
Cheektowaga	NY	42.909	-78.7508
Chefornak	AK	60.1519	-164.2521
Chehalis	WA	46.6642	-122.9654
Chelan	WA	47.8443	-120.0136
Chelan Falls	WA	47.7994	-119.9883
Chelsea	AL	33.309	-86.6351
Chelsea	IA	41.9205	-92.3944
Chelsea	MA	42.3968	-71.0313
Chelsea	MI	42.3114	-84.0194
Chelsea	OK	36.532	-95.4346
Chelsea	SD	45.1676	-98.7434
Chelsea	VT	43.9917	-72.4512
Chelsea	WI	45.2929	-90.3054
Chelsea Cove	NY	41.6132	-73.747
Cheltenham	PA	40.0631	-75.0935
Chelyan	WV	38.1957	-81.4928
Chemult	OR	43.2151	-121.785
Chemung	IL	42.4162	-88.6642
Chena Ridge	AK	64.7943	-148.0329
Chenango Bridge	NY	42.1714	-75.8577
Chenega	AK	60.092	-147.9947
Chenequa	WI	43.1231	-88.3814
Cheney	KS	37.6353	-97.7797
Cheney	NE	40.726	-96.5936
Cheney	WA	47.4911	-117.5815
Cheneyville	LA	31.011	-92.2901
Chenoa	IL	40.7376	-88.7278
Chenoweth	OR	45.6164	-121.2343
Chepachet	RI	41.9108	-71.6621
Cheraw	CO	38.1077	-103.511
Cheraw	SC	34.6979	-79.914
Cheriton	VA	37.2944	-75.9655
Cherokee	AL	34.7577	-87.9656
Cherokee	AR	36.2913	-91.5694
Cherokee	CA	39.6509	-121.5336
Cherokee	IA	42.7495	-95.5522
Cherokee	KS	37.345	-94.8213
Cherokee	NC	35.486	-83.3011
Cherokee	OK	36.7507	-98.3577
Cherokee Falls	SC	35.0639	-81.5445
Cherokee Pass	MO	37.4875	-90.295
Cherokee Strip	CA	35.4696	-119.2615
Cherry	IL	41.4281	-89.2132
Cherry Branch	NC	34.9343	-76.8112
Cherry Creek	CO	39.6095	-104.8645
Cherry Creek	NY	42.2958	-79.1009
Cherry Creek	SD	44.6047	-101.4993
Cherry Fork	OH	38.8872	-83.6126
Cherry Grove	OH	39.0802	-84.322
Cherry Grove	OR	45.4507	-123.2481
Cherry Grove	WA	45.8022	-122.5768
Cherry Hill	VA	38.5674	-77.2863
Cherry Hill Mall	NJ	39.9382	-75.0124
Cherry Hills	CO	39.6374	-104.9475
Cherry Log	GA	34.7851	-84.381
Cherry Tree	OK	35.7465	-94.6439
Cherry Tree	PA	40.7257	-78.8125
Cherry Valley	AR	35.4028	-90.7536
Cherry Valley	CA	33.9796	-116.9694
Cherry Valley	IL	42.2352	-88.9751
Cherry Valley	NY	42.7982	-74.7522
Cherry Valley	PA	41.1594	-79.8012
Cherryland	CA	37.6792	-122.1038
Cherryvale	KS	37.2691	-95.5534
Cherryvale	SC	33.9495	-80.4593
Cherryville	NC	35.3846	-81.3789
Cherryville	PA	40.7566	-75.5325
Chesaning	MI	43.1855	-84.1199
Chesapeake	MD	39.5272	-75.8117
Chesapeake	MO	37.1148	-93.6788
Chesapeake	OH	38.4269	-82.4562
Chesapeake	VA	36.6794	-76.3018
Chesapeake	WV	38.2229	-81.5362
Chesapeake Beach	MD	38.6895	-76.5544
Chesapeake Landing	MD	39.2693	-76.1572
Chesapeake Ranch Estates	MD	38.3576	-76.4174
Cheshire	CT	41.5041	-72.8969
Cheshire	MA	42.5611	-73.1623
Cheshire	OH	38.9511	-82.1143
Cheshire	OR	44.1901	-123.2834
Chesilhurst	NJ	39.7298	-74.8805
Chesnee	SC	35.1462	-81.863
Chest Springs	PA	40.5781	-78.6105
Chester	AR	35.6778	-94.1778
Chester	CA	40.3017	-121.2325
Chester	GA	32.3944	-83.1557
Chester	IA	43.4916	-92.364
Chester	IL	37.9258	-89.8277
Chester	MA	42.2807	-72.9801
Chester	MD	38.9601	-76.2876
Chester	MT	48.5113	-110.9661
Chester	NE	40.0102	-97.6181
Chester	NJ	40.7906	-74.6901
Chester	NY	41.3569	-74.2769
Chester	OK	36.2157	-98.9213
Chester	PA	39.8456	-75.3719
Chester	SC	34.705	-81.2132
Chester	SD	43.8996	-96.9278
Chester	TX	30.9213	-94.6001
Chester	VA	37.352	-77.4337
Chester	VT	43.2692	-72.5963
Chester	WV	40.6129	-80.5627
Chester Center	CT	41.403	-72.4569
Chester Gap	VA	38.8501	-78.1316
Chester Heights	PA	39.8926	-75.469
Chester Hill	PA	40.891	-78.2307
Chesterbrook	PA	40.0704	-75.4551
Chesterfield	IL	39.2566	-90.0668
Chesterfield	IN	40.113	-85.5943
Chesterfield	MO	38.6581	-90.576
Chesterfield	SC	34.733	-80.078
Chesterfield	TN	35.6528	-88.267
Chesterhill	OH	39.4944	-81.8682
Chesterland	OH	41.5283	-81.3575
Chesterton	IN	41.5998	-87.055
Chestertown	MD	39.2204	-76.0705
Chestertown	NY	43.6431	-73.7835
Chesterville	OH	40.4751	-82.6809
Chestnut	IL	40.0537	-89.1871
Chestnut Hill	PA	40.7228	-75.2072
Chestnut Ridge	NY	41.0849	-74.0481
Cheswick	PA	40.543	-79.801
Cheswold	DE	39.2188	-75.5882
Chetek	WI	45.3161	-91.6532
Chetopa	KS	37.0374	-95.0922
Chevak	AK	61.5296	-165.5941
Cheval	FL	28.148	-82.5173
Cheverly	MD	38.9259	-76.9135
Cheviot	OH	39.1577	-84.6139
Chevy Chase	MD	38.9925	-77.0749
Chevy Chase Heights	PA	40.6404	-79.1456
Chevy Chase Section Five	MD	38.984	-77.074
Chevy Chase Section Three	MD	38.9793	-77.0742
Chevy Chase View	MD	39.0192	-77.0811
Chewalla	TN	35.0209	-88.6427
Chewelah	WA	48.2826	-117.7169
Chewey	OK	36.1125	-94.7257
Chewsville	MD	39.6484	-77.6312
Chewton	PA	40.8976	-80.3185
Cheyenne	OK	35.6109	-99.6764
Cheyenne	WY	41.1273	-104.7902
Cheyenne Wells	CO	38.8192	-102.352
Cheyney University	PA	39.9342	-75.5306
Chiawuli Tak	AZ	31.941	-111.7765
Chicago	IL	41.837	-87.6849
Chicago Heights	IL	41.5107	-87.6347
Chicago Ridge	IL	41.7034	-87.7795
Chical	NM	34.8658	-106.6671
Chickaloon	AK	61.8153	-148.292
Chickamauga	GA	34.8775	-85.2883
Chickamaw Beach	MN	46.745	-94.3778
Chickasaw	AL	30.7715	-88.0797
Chickasaw	OH	40.4362	-84.4937
Chickasaw Point	SC	34.5355	-83.0765
Chickasha	OK	35.0405	-97.9472
Chicken	AK	64.0877	-141.8283
Chico	CA	39.759	-121.8177
Chico	TX	33.2961	-97.7986
Chico	WA	47.6226	-122.7193
Chicopee	KS	37.3834	-94.7435
Chicopee	MA	42.1776	-72.5702
Chicora	PA	40.9525	-79.7391
Chidester	AR	33.7019	-93.0238
Chief Lake	WI	45.9387	-91.3359
Chiefland	FL	29.4922	-82.8663
Chignik	AK	56.2952	-158.3918
Chignik Lagoon	AK	56.3043	-158.5003
Chignik Lake	AK	56.2732	-158.7934
Chilchinbito	AZ	36.492	-110.0492
Chilcoot-Vinton	CA	39.8067	-120.1389
Childers Hill	TN	35.0815	-88.3267
Childersburg	AL	33.2925	-86.3408
Childress	TX	34.4355	-100.2824
Chilhowee	MO	38.5886	-93.8562
Chilhowie	VA	36.8002	-81.6829
Chili	IN	40.8628	-86.029
Chili	NM	36.105	-106.1527
Chili	WI	44.6335	-90.3619
Chilili	NM	34.8974	-106.2331
Chillicothe	IA	41.0859	-92.5297
Chillicothe	IL	40.916	-89.5027
Chillicothe	MO	39.7961	-93.55
Chillicothe	OH	39.3405	-82.9961
Chillicothe	TX	34.2557	-99.5141
Chillum	MD	38.9667	-76.9789
Chilo	OH	38.7942	-84.1378
Chiloquin	OR	42.5764	-121.8678
Chilton	TX	31.286	-97.0604
Chilton	WI	44.0302	-88.1617
Chimayo	NM	35.9986	-105.945
Chimney Hill	VT	42.889	-72.9096
Chimney Point	CT	41.5015	-73.4414
Chimney Rock	NC	35.4503	-82.255
China	TX	30.0411	-94.3376
China Grove	NC	35.5725	-80.5748
China Grove	TX	29.3929	-98.3456
China Lake Acres	CA	35.64	-117.7665
China Spring	TX	31.6492	-97.3048
Chinchilla	PA	41.4858	-75.6665
Chincoteague	VA	37.9493	-75.3526
Chinese Camp	CA	37.8702	-120.4442
Chiniak	AK	57.5755	-152.279
Chinle	AZ	36.1511	-109.5787
Chino	CA	33.978	-117.6577
Chino Hills	CA	33.943	-117.7256
Chino Valley	AZ	34.7399	-112.4061
Chinook	MT	48.5901	-109.2318
Chinook	WA	46.2755	-123.9422
Chinquapin	NC	34.8292	-77.8246
Chipley	FL	30.7756	-85.54
Chippewa Falls	WI	44.9347	-91.3892
Chippewa Lake	OH	41.0741	-81.9035
Chippewa Park	OH	40.517	-83.8878
Chireno	TX	31.4989	-94.3459
Chisago	MN	45.3456	-92.91
Chisana	AK	62.11	-142.0505
Chisholm	ME	44.4929	-70.1926
Chisholm	MN	47.4875	-92.8794
Chistochina	AK	62.5964	-144.941
Chitina	AK	61.553	-144.1751
Chittenango	NY	43.0461	-75.8748
Chittenden	VT	43.7033	-72.9495
Chloride	AZ	35.4097	-114.1972
Choccolocco	AL	33.6677	-85.7072
Chocowinity	NC	35.5146	-77.1015
Choctaw	LA	29.8457	-90.7238
Choctaw	OK	35.485	-97.2699
Choctaw Lake	OH	39.9594	-83.4901
Choctaw Valley	CA	35.4486	-118.8872
Chokio	MN	45.5731	-96.1742
Chokoloskee	FL	25.8142	-81.3601
Choptank	MD	38.6823	-75.9494
Choteau	MT	47.8137	-112.1794
Choudrant	LA	32.5331	-92.5262
Chouteau	OK	36.1895	-95.3389
Chowan Beach	NC	36.2139	-76.7124
Chowchilla	CA	37.1161	-120.242
Chrisman	IL	39.8044	-87.6749
Chrisney	IN	38.0106	-87.031
Christiana	PA	39.9545	-75.9973
Christiana	TN	35.7193	-86.4129
Christiansburg	OH	40.0567	-84.0255
Christiansburg	VA	37.1407	-80.4045
Christie	OK	35.976	-94.6469
Christine	ND	46.5751	-96.8066
Christine	TX	28.7862	-98.4977
Christmas	FL	28.5556	-80.9902
Christopher	IL	37.971	-89.053
Christopher Creek	AZ	34.321	-111.0072
Christoval	TX	31.1976	-100.4933
Chualar	CA	36.5711	-121.5103
Chuathbaluk	AK	61.5739	-159.247
Chubbuck	ID	42.9262	-112.4625
Chugcreek	WY	42.0535	-104.9079
Chugwater	WY	41.7557	-104.8229
Chuichu	AZ	32.7403	-111.7822
Chula	MO	39.9219	-93.4776
Chula Vista	CA	32.6277	-117.0152
Chula Vista	TX	28.6572	-100.4246
Chuluota	FL	28.6403	-81.1184
Chums Corner	MI	44.6765	-85.6582
Chumuckla	FL	30.7881	-87.226
Chunchula	AL	30.9272	-88.2082
Chunky	MS	32.3275	-88.9302
Chupadero	NM	35.8144	-105.9197
Church Creek	MD	38.5049	-76.154
Church Hill	MD	39.145	-75.9808
Church Hill	PA	40.6926	-77.5949
Church Hill	TN	36.5196	-82.7141
Church Point	LA	30.4037	-92.2145
Church Rock	NM	35.5692	-108.573
Churchill	MT	45.75	-111.3103
Churchill	OH	41.1695	-80.666
Churchill	PA	40.4388	-79.8416
Churchs Ferry	ND	48.2686	-99.1944
Churchtown	PA	40.1393	-75.9532
Churchville	NY	43.1023	-77.8816
Churchville	PA	40.1945	-75.0018
Churchville	VA	38.2247	-79.1614
Churdan	IA	42.1541	-94.4779
Churubusco	IN	41.2309	-85.3196
Ciales	PR	18.3341	-66.4719
Cibecue	AZ	34.0304	-110.492
Cibola	AZ	33.3741	-114.6763
Cibolo	TX	29.5701	-98.2178
Cicero	IL	41.8445	-87.7593
Cicero	IN	40.1219	-86.034
Cidra	PR	18.1775	-66.1585
Cienega Springs	AZ	34.1997	-114.2127
Cienegas Terrace	TX	29.369	-100.9429
Cimarron	KS	37.8097	-100.3453
Cimarron	NM	36.5083	-104.9104
Cimarron	OK	35.8888	-97.6032
Cimarron Hills	CO	38.8593	-104.7002
Cincinnati	AR	36.0453	-94.5273
Cincinnati	IA	40.6309	-92.9222
Cincinnati	OH	39.1402	-84.5058
Cinco Bayou	FL	30.4222	-86.6096
Cinco Ranch	TX	29.7399	-95.7607
Cinnamon Lake	OH	40.986	-82.1967
Circle	AK	65.8386	-144.1753
Circle	AZ	33.8149	-112.581
Circle	MT	47.4177	-105.587
Circle D-KC Estates	TX	30.1605	-97.2398
Circle Pines	MN	45.1437	-93.1475
Circleville	KS	39.5094	-95.8557
Circleville	OH	39.6012	-82.9325
Circleville	UT	38.1684	-112.2716
Cisco	IL	40.0116	-88.7254
Cisco	TX	32.3874	-98.9819
Cisne	IL	38.5139	-88.4371
Cissna Park	IL	40.567	-87.8922
Citronelle	AL	31.0973	-88.2498
Citrus	CA	34.1134	-117.8913
Citrus	TX	26.3279	-98.3922
Citrus Heights	CA	38.6948	-121.288
Citrus Hills	FL	28.8868	-82.4307
Citrus Park	AZ	33.5336	-112.4463
Citrus Park	FL	28.071	-82.5622
Citrus Springs	FL	28.9932	-82.4595
City View	SC	34.8625	-82.4258
City of Creede	CO	37.8486	-106.9251
City of the Sun	NM	31.8466	-107.6504
Clacks Canyon	AZ	35.2204	-114.0723
Claflin	KS	38.5246	-98.5369
Claiborne	LA	32.5412	-92.1962
Claire	SD	45.8566	-97.1035
Clairton	PA	40.2967	-79.889
Clallam Bay	WA	48.2535	-124.2578
Clam Gulch	AK	60.2089	-151.4042
Clam Lake	WI	46.1544	-90.9058
Clancy	MT	46.4493	-112.003
Clanton	AL	32.8456	-86.6195
Clappertown	PA	40.4027	-78.2778
Clara	MN	44.9574	-95.3677
Clara	MS	31.5831	-88.6916
Clarcona	FL	28.6309	-81.5013
Clare	IA	42.5874	-94.3444
Clare	MI	43.826	-84.7618
Claremont	CA	34.1249	-117.7139
Claremont	IL	38.7176	-87.9729
Claremont	MN	44.0449	-92.9972
Claremont	NC	35.7094	-81.1547
Claremont	NH	43.3865	-72.3345
Claremont	SD	45.6714	-98.0156
Claremont	VA	37.2273	-76.9666
Claremont Colony	SD	44.7129	-96.9512
Claremore	OK	36.3146	-95.6083
Clarence	IA	41.8858	-91.0579
Clarence	LA	31.8203	-93.0291
Clarence	MO	39.7432	-92.2601
Clarence	NY	42.9757	-78.5953
Clarence	PA	41.0463	-77.9503
Clarence Center	NY	43.0084	-78.6308
Clarendon	AR	34.693	-91.3063
Clarendon	PA	41.7806	-79.094
Clarendon	TX	34.9369	-100.8921
Clarendon Hills	IL	41.7984	-87.9572
Clarinda	IA	40.7377	-95.0337
Clarington	OH	39.7809	-80.865
Clarion	IA	42.732	-93.7298
Clarion	PA	41.2094	-79.3801
Clarissa	MN	46.1285	-94.9491
Clarita	OK	34.4841	-96.4449
Clark	MO	39.2797	-92.3595
Clark	PA	41.2877	-80.4047
Clark	SD	44.8809	-97.7348
Clark Colony	SD	44.7914	-97.9815
Clark Fork	ID	48.148	-116.173
Clark Mills	NY	43.0846	-75.3761
Clark's Point	AK	58.833	-158.5273
Clarkdale	AZ	34.748	-112.0587
Clarkedale	AR	35.297	-90.2103
Clarkesville	GA	34.6093	-83.5275
Clarkfield	MN	44.7903	-95.8076
Clarkrange	TN	36.1857	-85.0096
Clarks	LA	32.0288	-92.1408
Clarks	NE	41.2163	-97.8395
Clarks Green	PA	41.5009	-75.6953
Clarks Grove	MN	43.7627	-93.328
Clarks Hill	IN	40.2472	-86.7244
Clarks Hill	SC	33.6582	-82.166
Clarks Mills	WI	44.0911	-87.8626
Clarks Summit	PA	41.4902	-75.7065
Clarksburg	CA	38.4193	-121.5416
Clarksburg	IN	39.435	-85.3492
Clarksburg	MD	39.2229	-77.2661
Clarksburg	MO	38.6613	-92.6665
Clarksburg	OH	39.5058	-83.1543
Clarksburg	TN	35.8705	-88.3937
Clarksburg	WV	39.2703	-80.3618
Clarksdale	MO	39.8138	-94.5508
Clarksdale	MS	34.1938	-90.5686
Clarkson	KY	37.4929	-86.227
Clarkson	NE	41.7234	-97.1215
Clarkson	NY	43.2398	-77.9162
Clarkson Valley	MO	38.6253	-90.593
Clarkston	GA	33.8135	-84.2418
Clarkston	UT	41.9205	-112.0504
Clarkston	WA	46.4154	-117.0501
Clarkston Heights-Vineland	WA	46.3754	-117.092
Clarksville	AR	35.4539	-93.4816
Clarksville	IA	42.7792	-92.6684
Clarksville	IN	38.3221	-85.7676
Clarksville	MI	42.8421	-85.2425
Clarksville	MO	39.3695	-90.9049
Clarksville	OH	39.4018	-83.9889
Clarksville	OK	35.8241	-95.5141
Clarksville	PA	39.9744	-80.0439
Clarksville	TN	36.5664	-87.3452
Clarksville	TX	32.535	-94.8936
Clarksville	VA	36.6182	-78.5645
Clarkton	MO	36.452	-89.9681
Clarkton	NC	34.4886	-78.6558
Clarktown	OH	38.8506	-82.9086
Clary	VA	39.0277	-78.3371
Clarysville	MD	39.642	-78.8889
Claryville	KY	38.914	-84.4095
Clatonia	NE	40.4653	-96.8511
Clatskanie	OR	46.1046	-123.2045
Claude	TX	35.1074	-101.3629
Claverack-Red Mills	NY	42.2295	-73.7223
Clawson	MI	42.5367	-83.1504
Clawson	UT	39.1314	-111.0989
Claxton	GA	32.1621	-81.9097
Clay	AL	33.6966	-86.6082
Clay	CA	38.314	-121.1596
Clay	IL	38.6858	-88.3486
Clay	IN	39.277	-87.1127
Clay	KY	37.8608	-83.9297
Clay	PA	40.219	-76.239
Clay	TX	30.3885	-96.3449
Clay	WV	38.4615	-81.0849
Clay Center	KS	39.3812	-97.1274
Clay Center	NE	40.5255	-98.055
Clay Center	OH	41.5731	-83.3641
Clay Springs	AZ	34.3593	-110.3043
Claycomo	MO	39.1986	-94.4788
Clayhatchee	AL	31.2369	-85.7215
Claymont	DE	39.8032	-75.4605
Claypool	AZ	33.4061	-110.8419
Claypool	IN	41.1308	-85.8823
Claypool Hill	VA	37.0647	-81.75
Claysburg	PA	40.2914	-78.4514
Claysville	PA	40.1206	-80.4133
Clayton	AL	31.8823	-85.4605
Clayton	CA	37.9403	-121.9301
Clayton	DE	39.2741	-75.6315
Clayton	GA	34.8766	-83.4033
Clayton	IA	42.9023	-91.1493
Clayton	ID	44.2592	-114.3831
Clayton	IL	40.0306	-90.958
Clayton	IN	39.6884	-86.5219
Clayton	KS	39.7369	-100.1765
Clayton	LA	31.7222	-91.5346
Clayton	MI	41.8648	-84.2347
Clayton	MO	38.6444	-90.3302
Clayton	NC	35.6581	-78.446
Clayton	NJ	39.6641	-75.0744
Clayton	NM	36.446	-103.1489
Clayton	NY	44.2375	-76.0827
Clayton	OH	39.8695	-84.3254
Clayton	OK	34.5861	-95.3557
Clayton	WA	48.0012	-117.5612
Clayton	WI	45.3275	-92.1645
Clayville	NY	42.978	-75.2507
Clayville	RI	41.7692	-71.6921
Cle Elum	WA	47.1946	-120.9528
Clear Creek	CA	40.3071	-121.0554
Clear Creek	UT	39.6433	-111.1548
Clear Lake	IA	43.1351	-93.3737
Clear Lake	IN	41.739	-84.8344
Clear Lake	MN	45.4486	-94.0014
Clear Lake	SD	44.7563	-96.6902
Clear Lake	WA	46.9284	-122.305
Clear Lake	WI	45.248	-92.2678
Clear Lake Shores	TX	29.5443	-95.0325
Clear Spring	MD	39.6561	-77.9304
Clearbrook	MN	47.6962	-95.4293
Clearbrook	NJ	40.3098	-74.4652
Clearfield	IA	40.8006	-94.483
Clearfield	PA	41.0215	-78.4394
Clearfield	UT	41.097	-112.0179
Clearfield Colony	SD	43.1439	-98.1421
Clearlake	CA	38.96	-122.6332
Clearlake Oaks	CA	39.0206	-122.6569
Clearlake Riviera	CA	38.9514	-122.7222
Clearmont	MO	40.508	-95.0326
Clearmont	WY	44.6399	-106.3813
Clearview	OK	35.3982	-96.187
Clearview	WA	47.8292	-122.1451
Clearview	WV	40.1391	-80.6908
Clearview Acres	WY	41.5842	-109.28
Clearville	PA	39.9188	-78.3838
Clearwater	FL	27.9794	-82.7713
Clearwater	KS	37.51	-97.4975
Clearwater	MN	45.4099	-94.0446
Clearwater	NE	42.1708	-98.1895
Clearwater	SC	33.5028	-81.9111
Cleary	MS	32.1577	-90.1965
Cleaton	KY	37.2514	-87.0906
Cleburne	TX	32.355	-97.4116
Cleghorn	IA	42.8125	-95.7127
Clementon	NJ	39.8027	-74.9838
Clements	MN	44.3801	-95.0548
Clemmons	NC	36.0332	-80.3867
Clemons	IA	42.1139	-93.1587
Clemson	SC	34.6836	-82.8106
Clemson University	SC	34.6756	-82.8352
Clendenin	WV	38.4845	-81.3515
Cleo Springs	OK	36.4049	-98.44
Cleona	PA	40.3385	-76.4771
Cleone	CA	39.4902	-123.7757
Cleora	OK	36.595	-94.9429
Clermont	FL	28.5333	-81.7202
Clermont	GA	34.4801	-83.7704
Clermont	IA	42.9996	-91.6523
Clermont	IN	39.8165	-86.3207
Cleveland	AL	34.0022	-86.5614
Cleveland	FL	26.9517	-81.99
Cleveland	GA	34.597	-83.7607
Cleveland	IL	41.5032	-90.317
Cleveland	MN	44.3236	-93.8353
Cleveland	MO	38.6778	-94.6
Cleveland	MS	33.744	-90.7285
Cleveland	NC	35.7331	-80.6817
Cleveland	ND	46.891	-99.1196
Cleveland	NY	43.24	-75.8842
Cleveland	OH	41.4785	-81.6794
Cleveland	OK	36.3109	-96.4722
Cleveland	TN	35.18	-84.8713
Cleveland	TX	30.3382	-95.0903
Cleveland	UT	39.3495	-110.8555
Cleveland	VA	36.9437	-82.1526
Cleveland	WI	43.9181	-87.7498
Cleveland Heights	OH	41.5111	-81.5618
Clever	MO	37.0315	-93.4709
Cleves	OH	39.1646	-84.7414
Clewiston	FL	26.7528	-80.9392
Cliff	MO	37.0251	-94.5172
Cliff	NM	32.966	-108.6176
Cliffdell	WA	46.9222	-121.043
Clifford	IN	39.2826	-85.8691
Clifford	MI	43.3151	-83.1796
Clifford	ND	47.3482	-97.4101
Cliffside	NC	35.248	-81.7653
Cliffside Park	NJ	40.822	-73.9879
Cliffwood Beach	NJ	40.4432	-74.2178
Clifton	AZ	33.0296	-109.284
Clifton	CO	39.0767	-108.4605
Clifton	ID	42.1873	-112.0046
Clifton	IL	40.9347	-87.9343
Clifton	KS	39.5681	-97.2806
Clifton	NJ	40.8621	-74.1604
Clifton	OH	39.7972	-83.8254
Clifton	SC	34.9861	-81.8204
Clifton	TN	35.3773	-87.9912
Clifton	TX	31.782	-97.5819
Clifton	VA	38.7801	-77.386
Clifton	WV	39.0042	-82.0392
Clifton Forge	VA	37.8233	-79.8252
Clifton Gardens	NY	42.8471	-73.7826
Clifton Heights	PA	39.9301	-75.2958
Clifton Hill	MO	39.4386	-92.6637
Clifton Knolls-Mill Creek	NY	42.8507	-73.8064
Clifton Springs	NY	42.9608	-77.1348
Cliftondale Park	VA	37.8249	-79.7981
Climax	GA	30.8757	-84.4312
Climax	KS	37.7192	-96.224
Climax	MI	42.2383	-85.336
Climax	MN	47.6095	-96.8122
Climax Springs	MO	38.1004	-93.0528
Climbing Hill	IA	42.3394	-96.0811
Clinchco	VA	37.1574	-82.3545
Clinchport	VA	36.68	-82.7442
Clint	TX	31.5902	-106.2287
Clinton	AR	35.579	-92.4557
Clinton	CT	41.2764	-72.529
Clinton	IA	41.8424	-90.2428
Clinton	IL	40.147	-88.9632
Clinton	IN	39.661	-87.4047
Clinton	KY	36.6658	-88.9941
Clinton	LA	30.8617	-91.0155
Clinton	MA	42.4189	-71.6862
Clinton	MD	38.7509	-76.9027
Clinton	ME	44.6446	-69.4887
Clinton	MI	42.0683	-83.9657
Clinton	MN	45.4669	-96.4426
Clinton	MO	38.3712	-93.7681
Clinton	MS	32.3544	-90.3419
Clinton	MT	46.7718	-113.7205
Clinton	NC	35.0004	-78.3315
Clinton	NE	42.7597	-102.3479
Clinton	NJ	40.6368	-74.9152
Clinton	NY	43.0489	-75.3785
Clinton	OH	40.9281	-81.6311
Clinton	OK	35.5071	-98.9705
Clinton	PA	40.4923	-80.297
Clinton	SC	34.4739	-81.8609
Clinton	TN	36.0973	-84.1289
Clinton	UT	41.1387	-112.0664
Clinton	WA	47.9624	-122.3523
Clinton	WI	42.5575	-88.8681
Clintondale	NY	41.6903	-74.0427
Clintondale	PA	41.0185	-77.5208
Clintonville	PA	41.201	-79.8745
Clintonville	WI	44.6221	-88.7517
Clintwood	VA	37.153	-82.4599
Clio	AL	31.7085	-85.611
Clio	CA	39.7542	-120.5667
Clio	IA	40.636	-93.4514
Clio	MI	43.177	-83.7356
Clio	SC	34.579	-79.5461
Clipper Mills	CA	39.5324	-121.1666
Clitherall	MN	46.2737	-95.6333
Clive	IA	41.6132	-93.7979
Clontarf	MN	45.3798	-95.6799
Cloquet	MN	46.7251	-92.5013
Closter	NJ	40.9729	-73.9603
Cloud Creek	OK	36.2938	-94.7544
Cloud Lake	FL	26.6749	-80.0715
Cloudcroft	NM	32.9522	-105.7324
Clover	SC	35.1116	-81.2203
Clover	VA	36.8402	-78.7219
Clover Creek	WA	47.1433	-122.3805
Cloverdale	CA	38.7948	-123.0147
Cloverdale	IN	39.5212	-86.7987
Cloverdale	MS	31.4959	-91.4152
Cloverdale	OH	41.0193	-84.2998
Cloverdale	OR	45.2006	-123.8842
Cloverdale	VA	37.3561	-79.9036
Cloverland	IN	39.5043	-87.2257
Cloverleaf	TX	29.7891	-95.1763
Cloverleaf Colony	SD	44.1839	-97.5383
Cloverly	MD	39.1039	-76.9948
Cloverport	KY	37.8309	-86.6302
Clovis	CA	36.829	-119.6849
Clovis	NM	34.4386	-103.1942
Cluster Springs	VA	36.6045	-78.9231
Clute	TX	29.0259	-95.3982
Clutier	IA	42.0793	-92.4036
Clyattville	GA	30.6815	-83.3109
Clyde	CA	38.0254	-122.028
Clyde	KS	39.5918	-97.4002
Clyde	MO	40.2662	-94.6696
Clyde	NC	35.5331	-82.9108
Clyde	NJ	40.4873	-74.5132
Clyde	NY	43.0842	-76.8704
Clyde	OH	41.3036	-82.9794
Clyde	TX	32.4056	-99.5039
Clyde Hill	WA	47.6304	-122.218
Clyde Park	MT	45.8839	-110.6058
Clyman	WI	43.3117	-88.7231
Clymer	PA	40.6685	-79.0136
Coachella	CA	33.6904	-116.1431
Coahoma	MS	34.3663	-90.522
Coahoma	TX	32.2956	-101.3089
Coal	IL	41.2789	-88.2801
Coal	IN	39.2283	-87.0443
Coal	WV	37.6766	-81.2141
Coal Center	PA	40.07	-79.9012
Coal Creek	CO	39.9047	-105.3721
Coal Fork	WV	38.3281	-81.5235
Coal Grove	OH	38.4922	-82.6359
Coal Hill	AR	35.4369	-93.6652
Coal Run	KY	37.533	-82.5544
Coal Valley	IL	41.4384	-90.4394
Coaldale	CO	38.3557	-105.8131
Coaldale	PA	40.8197	-75.9161
Coalfield	TN	36.0228	-84.4425
Coalgate	OK	34.5323	-96.2212
Coaling	AL	33.1699	-87.3499
Coalinga	CA	36.1331	-120.339
Coalmont	IN	39.1896	-87.2195
Coalmont	PA	40.2112	-78.2
Coalmont	TN	35.3442	-85.7138
Coalport	PA	40.7464	-78.5297
Coalton	IL	39.2848	-89.303
Coalton	OH	39.1117	-82.6109
Coalville	IA	42.4401	-94.1158
Coalville	UT	40.9073	-111.4214
Coamo	PR	18.0783	-66.3632
Coarsegold	CA	37.2392	-119.701
Coates	MN	44.7151	-93.0321
Coatesville	IN	39.6884	-86.6694
Coatesville	PA	39.9852	-75.819
Coats	KS	37.5108	-98.8253
Coats	NC	35.4064	-78.6695
Coats Bend	AL	34.0733	-85.8746
Coatsburg	IL	40.0325	-91.1604
Cobalt	MO	37.5451	-90.2869
Cobb	CA	38.8353	-122.7224
Cobb	WI	42.9667	-90.3285
Cobb Island	MD	38.2637	-76.849
Cobbtown	FL	30.8797	-87.1289
Cobbtown	GA	32.2792	-82.1383
Cobden	IL	37.5333	-89.2544
Cobden	MN	44.2825	-94.8466
Cobleskill	NY	42.679	-74.4852
Cobre	NM	32.7804	-108.1106
Coburg	IA	40.9186	-95.2655
Coburg	OR	44.1385	-123.057
Coburn	PA	40.8661	-77.4639
Cochiti	NM	35.6104	-106.3501
Cochiti Lake	NM	35.6478	-106.3425
Cochituate	MA	42.3277	-71.3523
Cochran	GA	32.3873	-83.3514
Cochrane	WI	44.2271	-91.8411
Cochranton	PA	41.5191	-80.047
Cochranville	PA	39.8886	-75.9298
Cockeysville	MD	39.478	-76.6308
Cockrell Hill	TX	32.7382	-96.8886
Coco	PR	18.0013	-66.2607
Cocoa	FL	28.3766	-80.7633
Cocoa Beach	FL	28.3291	-80.6275
Cocoa West	FL	28.359	-80.7713
Coconut Creek	FL	26.2809	-80.1847
Codell	KS	39.1954	-99.1701
Cody	NE	42.9377	-101.2489
Cody	WY	44.5212	-109.0575
Coeburn	VA	36.9456	-82.4704
Coesse	IN	41.1275	-85.4007
Coeur d'Alene	ID	47.7035	-116.7939
Coffee	TX	32.1282	-95.4724
Coffee Creek	CA	41.0797	-122.7169
Coffee Creek	MT	47.349	-110.0826
Coffee Springs	AL	31.1658	-85.9109
Coffeen	IL	39.0882	-89.3898
Coffeeville	AL	31.7666	-88.086
Coffeeville	MS	33.9765	-89.6845
Coffey	MO	40.1055	-94.0065
Coffeyville	KS	37.0327	-95.6516
Coffman Cove	AK	56.0017	-132.842
Cofield	NC	36.3567	-76.9105
Cogdell	GA	31.1663	-82.7216
Coggon	IA	42.2778	-91.5299
Cogswell	ND	46.107	-97.7842
Cohasset	CA	39.9022	-121.7454
Cohasset	MN	47.2424	-93.6642
Cohassett Beach	WA	46.8649	-124.1061
Cohocton	NY	42.4999	-77.5
Cohoe	AK	60.267	-151.2982
Cohoes	NY	42.7729	-73.7078
Cohutta	GA	34.9553	-84.9672
Coin	IA	40.6558	-95.2349
Coinjock	NC	36.351	-75.952
Cokato	MN	45.0767	-94.1875
Cokeburg	PA	40.1	-80.0655
Cokedale	CO	37.1442	-104.6216
Coker	AL	33.2438	-87.6813
Coker Creek	TN	35.2632	-84.2882
Cokesbury	SC	34.29	-82.2087
Cokeville	WY	42.0793	-110.9519
Colbert	GA	34.0372	-83.2131
Colbert	OK	33.8584	-96.5076
Colburn	IN	40.5188	-86.7122
Colby	KS	39.3847	-101.0451
Colby	WI	44.9113	-90.3157
Colchester	CT	41.5776	-72.3327
Colchester	IL	40.4256	-90.7922
Colcord	OK	36.2647	-94.6923
Colcord	WV	37.9451	-81.4374
Cold Bay	AK	55.2155	-162.7755
Cold Brook	NY	43.2399	-75.0389
Cold Spring	KY	39.0156	-84.4345
Cold Spring	MN	45.4583	-94.4282
Cold Spring	NY	41.4192	-73.9547
Cold Spring Harbor	NY	40.8643	-73.4564
Cold Springs	CA	38.1613	-120.0535
Cold Springs	NV	39.6926	-119.9773
Coldfoot	AK	67.2475	-150.1081
Coldiron	KY	36.8283	-83.4529
Coldspring	TX	30.5893	-95.1312
Coldstream	KY	38.3143	-85.5263
Coldstream	OH	39.045	-84.3406
Coldwater	KS	37.2675	-99.3234
Coldwater	MI	41.946	-84.9993
Coldwater	MS	34.6904	-89.9755
Coldwater	OH	40.483	-84.6333
Cole	OK	35.0985	-97.5627
Cole Camp	MO	38.4596	-93.2021
Colebrook	NH	44.8949	-71.4944
Coleharbor	ND	47.5425	-101.2214
Coleman	FL	28.8028	-82.0708
Coleman	GA	31.6686	-84.893
Coleman	MI	43.7592	-84.5869
Coleman	OK	34.2647	-96.4206
Coleman	TX	31.8314	-99.4222
Coleman	WI	45.067	-88.0357
Colerain	NC	36.2016	-76.7664
Coleraine	MN	47.2587	-93.4539
Coleridge	NE	42.5064	-97.2031
Colesburg	IA	42.6388	-91.2011
Colesville	MD	39.0728	-77.0006
Coleta	IL	41.902	-89.7998
Coleville	CA	38.5806	-119.5029
Coleytown	CT	41.1769	-73.3434
Colfax	CA	39.0938	-120.9532
Colfax	IA	41.6798	-93.2363
Colfax	IL	40.5666	-88.6161
Colfax	IN	40.1942	-86.6669
Colfax	LA	31.5196	-92.6997
Colfax	ND	46.4709	-96.8725
Colfax	WA	46.9016	-117.3453
Colfax	WI	44.997	-91.7255
Collbran	CO	39.24	-107.9635
College	AK	64.8673	-147.8195
College	CA	39.0061	-122.0051
College Corner	OH	39.5689	-84.8114
College Park	GA	33.6414	-84.4635
College Park	MD	38.9963	-76.9356
College Place	WA	46.0416	-118.3894
College Springs	IA	40.6214	-95.121
College Station	AR	34.7005	-92.2284
College Station	TX	30.5852	-96.2964
Collegedale	TN	35.0535	-85.048
Collegeville	PA	40.1869	-75.4575
Colleyville	TX	32.8915	-97.1497
Colliers	WV	40.3651	-80.5377
Collierville	CA	38.2128	-121.265
Collierville	TN	35.0489	-89.6971
Collingdale	PA	39.9151	-75.2776
Collings Lakes	NJ	39.5952	-74.8884
Collingswood	NJ	39.9153	-75.0784
Collins	AR	33.5323	-91.5724
Collins	GA	32.1792	-82.1099
Collins	IA	41.9024	-93.3081
Collins	MO	37.8896	-93.6218
Collins	MS	31.6483	-89.5676
Collins	OH	41.2541	-82.4824
Collins	WI	44.0857	-87.9811
Collins Colony	SD	44.5478	-97.7013
Collinsburg	PA	40.2209	-79.7812
Collinston	LA	32.6893	-91.8718
Collinsville	AL	34.2672	-85.8686
Collinsville	CT	41.8222	-72.9245
Collinsville	IL	38.6757	-90.0058
Collinsville	MS	32.4873	-88.8443
Collinsville	OK	36.3693	-95.8618
Collinsville	TX	33.5594	-96.9072
Collinsville	VA	36.721	-79.9116
Collinwood	TN	35.1745	-87.7441
Collyer	KS	39.0373	-100.1183
Colma	CA	37.6767	-122.4528
Colman	SD	43.9835	-96.8147
Colmar Manor	MD	38.9268	-76.9438
Colmesneil	TX	30.9097	-94.4221
Colo	IA	42.0145	-93.3186
Cologne	MN	44.7698	-93.7924
Cologne	NJ	39.4932	-74.6084
Coloma	CA	38.8026	-120.8946
Coloma	MI	42.1866	-86.3093
Coloma	WI	44.0387	-89.5311
Colome	SD	43.2599	-99.7173
Colon	MI	41.9627	-85.3194
Colon	NE	41.2981	-96.6073
Colona	CO	38.3275	-107.7793
Colona	IL	41.4734	-90.3324
Colonia	NJ	40.5893	-74.3114
Colonial Beach	VA	38.2644	-76.9937
Colonial Heights	TN	36.4945	-82.4906
Colonial Heights	VA	37.2617	-77.3968
Colonial Park	PA	40.2987	-76.807
Colonial Pine Hills	SD	44.0137	-103.3149
Colonie	NY	42.7209	-73.8317
Colony	AL	33.9414	-86.902
Colony	KS	38.0728	-95.3622
Colony	OK	35.3485	-98.6715
Colony Park	PA	40.3492	-75.9798
Colorado	AZ	36.9701	-112.9853
Colorado	CO	37.9394	-104.8431
Colorado	TX	32.3995	-100.8583
Colorado Acres	TX	27.6449	-99.2143
Colorado Springs	CO	38.8673	-104.7607
Colp	IL	37.8073	-89.0785
Colquitt	GA	31.1732	-84.7324
Colstrip	MT	45.8945	-106.6284
Colt	AR	35.1329	-90.8129
Colton	CA	34.0545	-117.325
Colton	NY	44.5651	-74.9467
Colton	SD	43.7875	-96.9286
Colton	WA	46.5675	-117.1284
Columbia	AL	31.2954	-85.1102
Columbia	CA	38.0312	-120.4134
Columbia	IL	38.4581	-90.216
Columbia	IN	41.1631	-85.4788
Columbia	KY	37.1034	-85.3075
Columbia	LA	32.1021	-92.0764
Columbia	MD	39.2011	-76.859
Columbia	MO	38.9473	-92.3264
Columbia	MS	31.2569	-89.8254
Columbia	NC	35.9234	-76.2405
Columbia	NJ	40.9259	-75.0941
Columbia	OR	45.8975	-122.8124
Columbia	PA	40.0349	-76.4959
Columbia	SC	34.0405	-80.9061
Columbia	SD	45.6148	-98.3106
Columbia	TN	35.6238	-87.0425
Columbia	VA	37.7538	-78.1634
Columbia Falls	MT	48.3715	-114.1918
Columbia Furnace	VA	38.8749	-78.6148
Columbia Heights	MN	45.0491	-93.2467
Columbiana	AL	33.1915	-86.6156
Columbiana	OH	40.8855	-80.6678
Columbiaville	MI	43.1543	-83.4042
Columbine	CO	39.5886	-105.0692
Columbine Valley	CO	39.5996	-105.0309
Columbus	GA	32.5102	-84.8749
Columbus	IA	41.2592	-91.3747
Columbus	IL	39.9865	-91.145
Columbus	IN	39.2087	-85.9191
Columbus	KS	37.1716	-94.8441
Columbus	KY	36.7598	-89.1019
Columbus	MN	45.2549	-93.1077
Columbus	MS	33.5082	-88.4071
Columbus	MT	45.636	-109.2488
Columbus	NC	35.2512	-82.2098
Columbus	ND	48.905	-102.7812
Columbus	NE	41.4371	-97.3574
Columbus	NM	31.8274	-107.6423
Columbus	OH	39.9839	-82.9849
Columbus	PA	41.9479	-79.5832
Columbus	TX	29.7045	-96.5589
Columbus	WI	43.3368	-89.03
Columbus AFB	MS	33.6276	-88.4454
Columbus Grove	OH	40.9198	-84.0603
Columbus Junction	IA	41.2789	-91.3639
Colusa	CA	39.2	-122.0095
Colver	PA	40.5427	-78.7892
Colville	WA	48.5454	-117.8985
Colwell	IA	43.1572	-92.5916
Colwich	KS	37.7818	-97.5363
Colwyn	PA	39.9118	-75.2531
Comanche	OK	34.3625	-97.9799
Comanche	TX	31.9005	-98.6044
Comanche Creek	CO	39.6061	-104.3358
Combee Settlement	FL	28.0601	-81.9042
Combes	TX	26.2465	-97.7268
Combine	TX	32.5901	-96.5172
Combined Locks	WI	44.262	-88.3095
Combs	KY	37.2692	-83.2157
Comer	GA	34.0625	-83.1273
Comerío	PR	18.2195	-66.2251
Comfort	TX	29.9723	-98.9047
Comfort	WV	38.1317	-81.6102
Comfrey	MN	44.1111	-94.9028
Commack	NY	40.8434	-73.2833
Commerce	CA	33.9945	-118.15
Commerce	CO	39.8828	-104.7949
Commerce	GA	34.2143	-83.4757
Commerce	MO	37.16	-89.447
Commerce	OK	36.9349	-94.8615
Commerce	TX	33.241	-95.8989
Commercial Point	OH	39.7891	-83.0195
Commiskey	IN	38.8605	-85.643
Commodore	PA	40.7151	-78.9348
Como	IL	41.7665	-89.7653
Como	MS	34.5136	-89.9399
Como	NC	36.4983	-76.9996
Como	TX	33.0597	-95.4752
Como	WI	42.6131	-88.4861
Comobabi	AZ	32.0554	-111.7988
Compo	CT	41.1228	-73.3515
Comptche	CA	39.2651	-123.5897
Compton	CA	33.894	-118.2275
Compton	IL	41.6941	-89.0863
Comstock	MN	46.6596	-96.7465
Comstock	NE	41.5572	-99.243
Comstock Northwest	MI	42.3213	-85.517
Comstock Park	MI	43.0441	-85.6763
Comunas	PR	18.0846	-65.8435
Conasauga	TN	35.0052	-84.7276
Conashaugh Lakes	PA	41.304	-74.9925
Concepcion	TX	27.3951	-98.3556
Conception	MO	40.2388	-94.6809
Conception Junction	MO	40.2684	-94.6914
Conchas Dam	NM	35.3548	-104.1954
Concho	AZ	34.4738	-109.6083
Conconully	WA	48.5586	-119.7521
Concord	AL	33.462	-87.0404
Concord	AR	35.6663	-91.8606
Concord	CA	37.9722	-122.0016
Concord	GA	33.0921	-84.4388
Concord	IL	39.8156	-90.3704
Concord	KY	38.6881	-83.4921
Concord	MI	42.177	-84.6455
Concord	MO	38.5117	-90.3509
Concord	NC	35.3921	-80.6355
Concord	NE	42.3842	-96.9893
Concord	NH	43.2325	-71.5613
Concord	VA	37.3448	-78.9829
Concord	VT	44.4356	-71.8864
Concorde Hills	OH	39.2108	-84.3573
Concordia	KS	39.5669	-97.6468
Concordia	MO	38.9875	-93.5692
Concordia	NJ	40.3146	-74.4474
Concow	CA	39.7703	-121.5135
Concrete	WA	48.5326	-121.7552
Conde	SD	45.1573	-98.0955
Condon	MT	47.5344	-113.6911
Condon	OR	45.2366	-120.1859
Conehatta	MS	32.4666	-89.2669
Conejo	NM	35.6287	-105.9423
Conejos	CO	37.0873	-106.016
Conestee	SC	34.7638	-82.3516
Conestoga	PA	39.9398	-76.336
Conesus	NY	42.7263	-77.6697
Conesus Lake	NY	42.8022	-77.7011
Conesville	IA	41.3796	-91.3486
Conesville	OH	40.1851	-81.892
Conetoe	NC	35.8179	-77.4571
Coney Island	MO	36.5932	-93.3971
Confluence	PA	39.8099	-79.3559
Conger	MN	43.6153	-93.5275
Congers	NY	41.1491	-73.9464
Congerville	IL	40.6167	-89.2048
Congress	AZ	34.1534	-112.8656
Congress	OH	40.9253	-82.0559
Conicville	VA	38.829	-78.6813
Conkling Park	ID	47.3998	-116.7703
Conley	GA	33.6423	-84.3343
Conneaut	OH	41.9273	-80.5684
Conneaut Lake	PA	41.6027	-80.3094
Conneaut Lakeshore	PA	41.619	-80.3121
Conneautville	PA	41.7578	-80.3686
Connecticut Farms	NJ	40.693	-74.2715
Connell	WA	46.6605	-118.8406
Connellsville	PA	40.0159	-79.5896
Connelly Springs	NC	35.755	-81.497
Connelsville	MO	40.2778	-92.7018
Conner	MT	45.9258	-114.1335
Connersville	IN	39.658	-85.1417
Connerton	FL	28.3077	-82.4648
Connerville	OK	34.4421	-96.6297
Conning Towers-Nautilus Park	CT	41.3892	-72.0638
Connoquenessing	PA	40.8174	-80.0152
Connorville	OH	40.1937	-80.7176
Conover	NC	35.7152	-81.2168
Conrad	IA	42.2234	-92.8741
Conrad	MT	48.1741	-111.9466
Conrath	WI	45.3842	-91.0357
Conroe	TX	30.3287	-95.4846
Conroy	IA	41.7266	-91.9985
Conshohocken	PA	40.0772	-75.3041
Constableville	NY	43.5647	-75.4277
Constantia	NY	43.2586	-76.009
Constantine	MI	41.838	-85.6652
Continental	OH	41.0991	-84.2716
Continental Courts	PA	40.8705	-77.8657
Continental Divide	NM	35.4329	-108.3358
Contoocook	NH	43.2307	-71.7131
Contra Costa Centre	CA	37.926	-122.054
Convent	LA	30.0152	-90.8202
Converse	IN	40.5789	-85.8754
Converse	LA	31.7795	-93.7001
Converse	SC	34.9957	-81.8431
Converse	TX	29.5125	-98.3046
Convoy	OH	40.9173	-84.7059
Conway	AR	35.0744	-92.467
Conway	FL	28.4969	-81.333
Conway	IA	40.749	-94.6193
Conway	MI	45.4091	-84.8709
Conway	MO	37.5068	-92.831
Conway	NC	36.4389	-77.2287
Conway	ND	48.2343	-97.6751
Conway	NH	43.9867	-71.1204
Conway	PA	40.6663	-80.2402
Conway	SC	33.8419	-79.0457
Conway	WA	48.3357	-122.3444
Conway Springs	KS	37.3899	-97.6429
Conyers	GA	33.6575	-83.9838
Conyngham	PA	40.9912	-76.0599
Cook	MN	47.8357	-92.6889
Cook	NE	40.5106	-96.1616
Cooke	MT	45.0187	-109.9119
Cookeville	TN	36.1469	-85.5127
Cookson	OK	35.7213	-94.9155
Cookstown	NJ	40.0437	-74.5477
Cooksville	IL	40.5427	-88.7147
Cool	TX	32.7983	-98.0123
Cool Valley	MO	38.725	-90.3058
Cooleemee	NC	35.8112	-80.5569
Coolidge	AZ	32.9336	-111.5236
Coolidge	GA	31.0108	-83.8665
Coolidge	KS	38.0414	-102.0078
Coolidge	TX	31.7514	-96.6522
Coolin	ID	48.476	-116.844
Coolville	OH	39.2162	-81.7996
Coon Rapids	IA	41.8747	-94.6785
Coon Rapids	MN	45.1764	-93.3115
Coon Valley	WI	43.7019	-91.0114
Cooper	FL	26.0481	-80.285
Cooper	TX	33.372	-95.6907
Cooper Landing	AK	60.4946	-149.8439
Coopers Plains	NY	42.1793	-77.1375
Coopersburg	PA	40.5104	-75.3919
Cooperstown	ND	47.4449	-98.1256
Cooperstown	NY	42.6989	-74.9307
Cooperstown	PA	41.4998	-79.8736
Coopersville	MI	43.0655	-85.9338
Cooperton	OK	34.8665	-98.8759
Coopertown	TN	36.4142	-86.9658
Coos Bay	OR	43.3811	-124.2326
Coosada	AL	32.4954	-86.3265
Coosawhatchie	SC	32.5863	-80.9338
Cooter	MO	36.0467	-89.8092
Copake	NY	42.1048	-73.5547
Copake Falls	NY	42.1202	-73.5247
Copake Lake	NY	42.1472	-73.5976
Copalis Beach	WA	47.1246	-124.1665
Copan	OK	36.9005	-95.9253
Cope	CO	39.6642	-102.8451
Cope	SC	33.3777	-81.0079
Copeland	KS	37.5402	-100.6286
Copeland	OK	36.6638	-94.8271
Copemish	MI	44.4817	-85.9252
Copenhagen	NY	43.8933	-75.6726
Copiague	NY	40.6704	-73.3928
Coplay	PA	40.6707	-75.4955
Coppell	TX	32.9633	-96.9906
Copper	MI	47.2842	-88.3875
Copper Canyon	TX	33.0967	-97.0971
Copper Center	AK	62.0011	-145.364
Copper Harbor	MI	47.4679	-87.8699
Copper Hill	AZ	33.4309	-110.7465
Copper Mountain	CO	39.4769	-106.2011
Copperas Cove	TX	31.1196	-97.9144
Copperhill	TN	34.999	-84.3913
Copperopolis	CA	37.9391	-120.6251
Copperton metro	UT	40.5661	-112.0979
Coppock	IA	41.1643	-91.7148
Coquille	OR	43.1803	-124.1842
Coquí	PR	17.9793	-66.2256
Cora	WY	42.9577	-109.9916
Coral	IL	42.218	-88.5662
Coral	PA	40.5036	-79.1752
Coral Gables	FL	25.6831	-80.2617
Coral Hills	MD	38.8723	-76.921
Coral Springs	FL	26.2707	-80.2593
Coral Terrace	FL	25.7462	-80.3045
Coralville	IA	41.6988	-91.5968
Coram	MT	48.4306	-114.0468
Coram	NY	40.8812	-73.0059
Coraopolis	PA	40.5146	-80.1618
Corazón	PR	17.994	-66.0834
Corbin	KY	36.9316	-84.1008
Corbin	NJ	39.3017	-74.7056
Corcoran	CA	36.0841	-119.5613
Corcoran	MN	45.1069	-93.578
Corcovado	PR	18.461	-66.7778
Cordaville	MA	42.2721	-71.5228
Cordele	GA	31.9561	-83.7701
Corder	MO	39.0992	-93.6389
Cordes Lakes	AZ	34.3103	-112.1073
Cordova	AK	60.5301	-145.6421
Cordova	AL	33.7618	-87.1994
Cordova	IL	41.677	-90.3207
Cordova	MD	38.868	-75.9989
Cordova	NC	34.9147	-79.8158
Cordova	NE	40.7164	-97.3516
Cordova	NM	36.0128	-105.8566
Cordova	SC	33.4345	-80.921
Cordry Sweetwater Lakes	IN	39.3069	-86.1238
Corfu	NY	42.9612	-78.4026
Corinna	ME	44.9227	-69.2659
Corinne	UT	41.5515	-112.125
Corinne	WV	37.5683	-81.3635
Corinth	AR	35.0695	-93.4201
Corinth	KY	38.4996	-84.6082
Corinth	MS	34.9484	-88.5136
Corinth	NY	43.2457	-73.8303
Corinth	TX	33.1447	-97.0708
Corley	IA	41.5777	-95.3306
Corn	OK	35.3791	-98.7817
Corn Creek	SD	43.5757	-101.2085
Cornelia	GA	34.5166	-83.5315
Cornelius	NC	35.4732	-80.8813
Cornelius	OR	45.5189	-123.051
Cornell	IL	40.992	-88.7299
Cornell	WI	45.1638	-91.1504
Cornersville	TN	35.3634	-86.8584
Cornfields	AZ	35.6512	-109.6757
Corning	AR	36.4137	-90.5836
Corning	CA	39.9282	-122.182
Corning	IA	40.9924	-94.7388
Corning	KS	39.6571	-96.0288
Corning	MO	40.2486	-95.4545
Corning	NY	42.1482	-77.0564
Corning	OH	39.6016	-82.0876
Cornish	ME	43.8001	-70.7951
Cornish	OK	34.1636	-97.5964
Cornish	UT	41.9672	-111.9587
Cornland	IL	39.9376	-89.4016
Cornlea	NE	41.68	-97.5669
Cornucopia	WI	46.8567	-91.1081
Cornville	AZ	34.7392	-111.9068
Cornwall	CT	41.8443	-73.3327
Cornwall	PA	40.2611	-76.411
Cornwall Bridge	CT	41.8062	-73.3844
Cornwall-on-Hudson	NY	41.4335	-74.0151
Cornwells Heights	PA	40.0771	-74.9516
Corona	CA	33.862	-117.5655
Corona	NM	34.2501	-105.597
Corona	SD	45.3352	-96.7646
Corona de Tucson	AZ	31.9486	-110.7819
Coronaca	SC	34.2518	-82.1053
Coronado	CA	32.6576	-117.1565
Coronita	CA	33.8759	-117.611
Corozal	PR	18.341	-66.3125
Corpus Christi	TX	27.7543	-97.1734
Corral	TX	33.0985	-97.2304
Corral Viejo	PR	18.0755	-66.6523
Corrales	NM	35.2396	-106.6271
Corralitos	CA	36.9842	-121.7894
Correctionville	IA	42.4776	-95.7832
Correll	MN	45.2319	-96.1626
Corrigan	TX	30.9988	-94.8275
Corriganville	MD	39.6946	-78.7973
Corry	PA	41.9282	-79.6331
Corsica	PA	41.1813	-79.2026
Corsica	SD	43.4222	-98.4074
Corsicana	TX	32.0824	-96.4667
Corte Madera	CA	37.9318	-122.5077
Cortez	CO	37.3498	-108.5767
Cortez	FL	27.4677	-82.6687
Cortland	IL	41.9372	-88.6893
Cortland	IN	38.9737	-85.9629
Cortland	NE	40.506	-96.706
Cortland	NY	42.6009	-76.1791
Cortland	OH	41.3321	-80.7195
Cortland West	NY	42.5942	-76.2259
Corunna	IN	41.4359	-85.1441
Corunna	MI	42.9834	-84.1159
Corvallis	MT	46.314	-114.1117
Corvallis	OR	44.5699	-123.2783
Corwin	OH	39.523	-84.0654
Corwin Springs	MT	45.1323	-110.7992
Corwith	IA	42.9889	-93.9582
Cory	IN	39.3813	-87.2039
Corydon	IA	40.7579	-93.3176
Corydon	IN	38.2129	-86.1256
Corydon	KY	37.7396	-87.7067
Cos Cob	CT	41.0486	-73.5919
Cosby	MO	39.8638	-94.6798
Cosby	TN	35.7951	-83.2457
Coshocton	OH	40.2618	-81.8473
Cosmopolis	WA	46.9543	-123.7729
Cosmos	MN	44.9359	-94.6954
Costa Mesa	CA	33.6659	-117.9123
Costilla	NM	36.9785	-105.5353
Cotati	CA	38.3285	-122.71
Cotesfield	NE	41.3576	-98.6336
Coto Laurel	PR	18.0491	-66.5517
Coto Norte	PR	18.4328	-66.4408
Coto de Caza	CA	33.597	-117.5865
Cotopaxi	CO	38.3728	-105.6855
Cottage	MD	38.9384	-76.9494
Cottage Grove	MN	44.8133	-92.9143
Cottage Grove	OR	43.7959	-123.0572
Cottage Grove	TN	36.3782	-88.479
Cottage Grove	WI	43.0922	-89.2053
Cottage Lake	WA	47.7465	-122.076
Cottageville	SC	32.9362	-80.4803
Cottageville	WV	38.8674	-81.8257
Cotter	AR	36.2819	-92.5208
Cotter	IA	41.2925	-91.462
Cottleville	MO	38.7516	-90.6578
Cotton	NM	32.1105	-108.8801
Cotton	PA	40.2799	-78.4812
Cotton Plant	AR	35.0059	-91.252
Cotton Valley	LA	32.8134	-93.4231
Cottondale	AL	33.193	-87.4549
Cottondale	FL	30.7897	-85.366
Cottonport	LA	30.9892	-92.051
Cottontown	TN	36.4489	-86.5336
Cottonwood	AL	31.054	-85.2996
Cottonwood	AZ	34.7508	-111.984
Cottonwood	CA	40.3903	-122.3156
Cottonwood	ID	46.051	-116.3498
Cottonwood	MN	44.611	-95.6719
Cottonwood	OK	34.5547	-96.2032
Cottonwood	SD	43.9704	-101.9041
Cottonwood	TX	32.4514	-96.4004
Cottonwood Falls	KS	38.3682	-96.5428
Cottonwood Heights	UT	40.6137	-111.8146
Cottonwood Shores	TX	30.555	-98.3276
Cotulla	TX	28.4364	-99.2367
Couderay	WI	45.7974	-91.2967
Coudersport	PA	41.7758	-78.016
Cougar	WA	46.0493	-122.3034
Coulee	WA	47.6117	-119.2895
Coulee Dam	WA	47.9685	-118.9763
Coulter	IA	42.733	-93.3701
Coulter	PA	40.3001	-79.7941
Coulterville	CA	37.7126	-120.1961
Coulterville	IL	38.1851	-89.6043
Counce	TN	35.0404	-88.2717
Council	ID	44.7332	-116.4368
Council Bluffs	IA	41.236	-95.8532
Council Grove	KS	38.6631	-96.4918
Council Hill	OK	35.5558	-95.6525
Country Club	CA	37.968	-121.3405
Country Club	FL	25.9395	-80.3092
Country Club	MO	39.8467	-94.8239
Country Club Estates	GA	31.207	-81.4627
Country Club Heights	IN	40.1245	-85.6878
Country Club Hills	IL	41.5635	-87.7254
Country Club Hills	MO	38.7209	-90.2751
Country Homes	WA	47.7478	-117.4199
Country Knolls	NY	42.9087	-73.8073
Country Lake Estates	NJ	39.949	-74.5379
Country Life Acres	MO	38.6222	-90.4554
Country Squire Lakes	IN	39.0379	-85.6853
Country Walk	FL	25.6329	-80.434
Countryside	IL	41.7742	-87.8752
Countryside	VA	39.0522	-77.4124
County Center	VA	38.6927	-77.3556
County Line	AL	33.8189	-86.7147
Coupeville	WA	48.2188	-122.6795
Coupland	TX	30.4569	-97.3924
Courtdale	PA	41.2849	-75.9143
Courtenay	ND	47.2241	-98.5685
Courtland	AL	34.6699	-87.3279
Courtland	CA	38.3329	-121.557
Courtland	KS	39.7832	-97.8962
Courtland	MN	44.2753	-94.3424
Courtland	MS	34.2411	-89.9433
Courtland	VA	36.7123	-77.062
Coushatta	LA	32.0258	-93.3406
Cousins Island	ME	43.7668	-70.143
Cove	AR	34.439	-94.4223
Cove	NC	35.189	-77.3205
Cove	OR	45.2964	-117.8102
Cove	TX	29.8139	-94.8122
Cove	UT	41.9683	-111.7794
Cove Creek	NC	36.2874	-81.7864
Cove Forge	PA	40.4791	-78.1734
Cove Neck	NY	40.8858	-73.4973
Covedale	OH	39.1267	-84.637
Covel	WV	37.4907	-81.3197
Covelo	CA	39.8002	-123.2526
Covenant Life	AK	59.3975	-136.123
Coventry	VT	44.8649	-72.27
Coventry Lake	CT	41.7792	-72.334
Covina	CA	34.0905	-117.8821
Covington	GA	33.6054	-83.8466
Covington	IN	40.1415	-87.3906
Covington	KY	39.0351	-84.5196
Covington	LA	30.4802	-90.1118
Covington	MI	46.5386	-88.5456
Covington	OH	40.117	-84.3507
Covington	OK	36.3075	-97.5864
Covington	TN	35.5659	-89.6485
Covington	TX	32.1791	-97.2609
Covington	VA	37.7811	-79.9854
Covington	WA	47.3648	-122.1046
Cow Creek	SD	44.5493	-100.468
Cowan	CA	37.5601	-120.9888
Cowan	IN	40.1058	-85.3908
Cowan	TN	35.163	-86.0141
Coward	SC	33.9718	-79.7501
Cowarts	AL	31.2062	-85.3098
Cowden	IL	39.2492	-88.8594
Cowen	WV	38.4106	-80.5539
Coweta	OK	35.9718	-95.671
Cowgill	MO	39.5608	-93.9262
Cowiche	WA	46.6719	-120.7119
Cowles	NE	40.1714	-98.449
Cowley	WY	44.8835	-108.4693
Cowlic	AZ	31.8047	-111.9876
Cowlington	OK	35.3096	-94.784
Cowpens	SC	35.0186	-81.8041
Coxsackie	NY	42.3576	-73.808
Coxton	KY	36.8586	-83.2709
Coy	AR	34.5405	-91.8713
Coyanosa	TX	31.241	-103.0648
Coyle	OK	35.9518	-97.236
Coyne Center	IL	41.4006	-90.5627
Coyote	NM	36.1509	-106.6076
Coyote Acres	TX	27.7132	-98.1346
Coyote Flats	TX	32.3559	-97.2924
Coyville	KS	37.6872	-95.8959
Cozad	NE	40.8613	-99.9864
Crab Orchard	IL	37.7236	-88.8103
Crab Orchard	KY	37.4623	-84.507
Crab Orchard	NE	40.3347	-96.4224
Crab Orchard	TN	35.9066	-84.8847
Crab Orchard	WV	37.741	-81.2308
Crabtree	OR	44.6376	-122.9059
Crabtree	PA	40.3638	-79.4695
Crafton	PA	40.4333	-80.0711
Cragsmoor	NY	41.6655	-74.3912
Craig	AK	55.4887	-133.1116
Craig	CO	40.5171	-107.5554
Craig	IA	42.8955	-96.3096
Craig	MO	40.1924	-95.3743
Craig	MT	47.0706	-111.968
Craig	NE	41.7853	-96.3624
Craig Beach	OH	41.1157	-80.9821
Craigmont	ID	46.2417	-116.4713
Craigsville	VA	38.0865	-79.3908
Craigsville	WV	38.3223	-80.6469
Craigville	IN	40.7769	-85.0913
Crainville	IL	37.7538	-89.0591
Cramerton	NC	35.23	-81.0733
Cranberry Lake	NY	44.1809	-74.8683
Cranbury	NJ	40.3135	-74.5202
Crandall	IN	38.2881	-86.0659
Crandall	TX	32.628	-96.4269
Crandon	WI	45.5678	-88.8955
Crandon Lakes	NJ	41.1227	-74.8405
Crane	IN	38.8943	-86.9013
Crane	MO	36.9013	-93.5681
Crane	MT	47.5794	-104.2386
Crane	OR	43.4179	-118.5875
Crane	TX	31.3918	-102.3503
Cranesville	PA	41.9026	-80.3365
Cranfills Gap	TX	31.7748	-97.833
Cranford	NJ	40.6544	-74.3086
Cranston	RI	41.7697	-71.485
Crary	ND	48.075	-98.6332
Crawford	CO	38.705	-107.6096
Crawford	GA	33.8832	-83.1554
Crawford	MS	33.3023	-88.6253
Crawford	NE	42.6846	-103.416
Crawford	TX	31.5379	-97.4468
Crawfordsville	AR	35.2267	-90.3242
Crawfordsville	IA	41.2139	-91.5366
Crawfordsville	IN	40.0419	-86.8976
Crawfordsville	OR	44.3561	-122.8649
Crawfordville	FL	30.1996	-84.3634
Crawfordville	GA	33.5546	-82.8967
Crayne	KY	37.2826	-88.0862
Creal Springs	IL	37.6198	-88.8374
Cream Ridge	NJ	40.1322	-74.5373
Credit River	MN	44.6708	-93.3611
Cree Lake	IN	41.5048	-85.275
Creedmoor	NC	36.125	-78.678
Creedmoor	TX	30.0738	-97.7373
Creekside	KY	38.2915	-85.57
Creekside	PA	40.6819	-79.1936
Creighton	MO	38.4966	-94.0721
Creighton	NE	42.4649	-97.9071
Crellin	MD	39.3886	-79.4685
Crenshaw	MS	34.5047	-90.1946
Crenshaw	PA	41.2517	-78.7541
Creola	AL	30.8742	-88.0095
Creola	LA	31.4269	-92.481
Cresaptown	MD	39.5935	-78.835
Cresbard	SD	45.1694	-98.9477
Crescent	CA	41.7645	-124.2008
Crescent	FL	29.4345	-81.5133
Crescent	GA	31.5187	-81.3702
Crescent	IA	41.3653	-95.8589
Crescent	IL	40.7717	-87.8566
Crescent	LA	30.2432	-91.2882
Crescent	OK	35.9519	-97.5944
Crescent	OR	43.4534	-121.6997
Crescent Bar	WA	47.2166	-119.9966
Crescent Beach	FL	29.7303	-81.2417
Crescent Lake	OR	43.5096	-121.9353
Crescent Mills	CA	40.1007	-120.9217
Crescent Springs	KY	39.0562	-84.5798
Crescent Springs	OK	35.8976	-97.6028
Crescent Valley	NV	40.4198	-116.5753
Cresco	IA	43.3717	-92.1163
Cressey	CA	37.421	-120.6557
Cresskill	NJ	40.94	-73.9583
Cresson	PA	40.4626	-78.5866
Cresson	TX	32.5299	-97.6153
Cressona	PA	40.6304	-76.1939
Crest	CA	32.8	-116.8671
Crest Hill	IL	41.5744	-88.1133
Crest View Heights	NY	42.0757	-76.1234
Crested Butte	CO	38.8678	-106.9773
Crestline	CA	34.2541	-117.2867
Crestline	KS	37.1701	-94.7064
Crestline	OH	40.7834	-82.7477
Creston	CA	35.5171	-120.5181
Creston	IA	41.0603	-94.3647
Creston	IL	41.9336	-88.9743
Creston	NE	41.708	-97.3627
Creston	OH	40.9767	-81.8999
Creston	WA	47.7594	-118.5199
Crestone	CO	37.9945	-105.6962
Crestview	FL	30.7479	-86.5793
Crestview	KY	39.0246	-84.4156
Crestview	NM	35.4878	-108.8574
Crestview Hills	KY	39.0243	-84.5699
Crestwood	IL	41.6456	-87.7401
Crestwood	KY	38.3437	-85.4777
Crestwood	MO	38.5569	-90.3782
Crestwood	NJ	39.9551	-74.3521
Creswell	NC	35.8714	-76.3991
Creswell	OR	43.9226	-123.014
Crete	IL	41.4405	-87.6245
Crete	NE	40.6248	-96.9537
Creve Coeur	IL	40.6441	-89.5974
Creve Coeur	MO	38.662	-90.443
Crewe	VA	37.181	-78.1304
Cricket	NC	36.1688	-81.1934
Cridersville	OH	40.6505	-84.1403
Crimora	VA	38.1617	-78.8438
Cripple Creek	CO	38.7466	-105.185
Crisfield	MD	37.9755	-75.8545
Crisman	CO	40.0434	-105.3724
Crittenden	KY	38.7885	-84.6019
Crivitz	WI	45.234	-88.007
Crocker	MO	37.9469	-92.2679
Crocker	SD	45.1141	-97.7708
Crocker	WA	47.0908	-122.1267
Crockett	CA	38.0519	-122.2201
Crockett	TX	31.3171	-95.4566
Crofton	KY	37.0479	-87.4835
Crofton	MD	39.0144	-76.68
Crofton	NE	42.7316	-97.4986
Croghan	NY	43.8943	-75.3915
Cromberg	CA	39.8684	-120.6904
Crompond	NY	41.2953	-73.84
Cromwell	IA	41.0405	-94.4618
Cromwell	IN	41.4033	-85.6143
Cromwell	MN	46.6793	-92.8709
Cromwell	OK	35.3407	-96.4596
Crook	CO	40.8588	-102.8014
Crook	SD	44.4381	-103.6434
Crooked Creek	AK	61.7967	-158.081
Crooked Creek	GA	33.2657	-83.2752
Crooked Creek	WV	37.884	-81.9747
Crooked Lake Park	FL	27.8306	-81.5902
Crooked River Ranch	OR	44.4242	-121.2757
Crooks	SD	43.6548	-96.8068
Crookston	MN	47.7747	-96.6064
Crookston	NE	42.9263	-100.7534
Crooksville	OH	39.7679	-82.0949
Croom	MD	38.7398	-76.7552
Crosby	MN	46.4933	-93.9457
Crosby	MS	31.2744	-91.0615
Crosby	ND	48.9162	-103.2966
Crosby	TX	29.9152	-95.0577
Crosbyton	TX	33.6413	-101.2377
Cross	FL	29.6386	-83.1248
Cross	MI	45.6439	-85.0312
Cross Anchor	SC	34.6442	-81.858
Cross Creek	PA	40.3264	-80.4091
Cross Hill	SC	34.3045	-81.9836
Cross Keys	PA	40.4457	-78.4293
Cross Lanes	WV	38.4356	-81.7699
Cross Mountain	TX	29.6492	-98.6663
Cross Plains	IN	38.9393	-85.2057
Cross Plains	TN	36.5412	-86.6766
Cross Plains	TX	32.1271	-99.1658
Cross Plains	WI	43.115	-89.6471
Cross Roads	PA	39.82	-76.5728
Cross Roads	TX	33.2204	-96.9958
Cross Timber	TX	32.4829	-97.3267
Cross Timbers	MO	38.0243	-93.2294
Crossett	AR	33.1228	-91.9581
Crossgate	KY	38.2793	-85.6296
Crosslake	MN	46.6782	-94.102
Crossnore	NC	36.0222	-81.9308
Crosspointe	VA	38.725	-77.2632
Crossville	AL	34.2827	-85.9997
Crossville	IL	38.1626	-88.0644
Crossville	TN	35.9534	-85.0302
Crosswicks	NJ	40.1399	-74.6365
Croswell	MI	43.2728	-82.6167
Crothersville	IN	38.7945	-85.84
Croton-on-Hudson	NY	41.2097	-73.9012
Crouch	ID	44.1154	-115.9758
Crouch Mesa	NM	36.748	-108.0853
Crouse	NC	35.4241	-81.3012
Crow Agency	MT	45.6027	-107.4592
Crowder	MS	34.1729	-90.1377
Crowder	OK	35.1182	-95.6778
Croweburg	KS	37.5536	-94.6723
Crowell	TX	33.9836	-99.7244
Crowheart	WY	43.3398	-109.2298
Crowley	CO	38.1935	-103.8597
Crowley	LA	30.2179	-92.3748
Crowley	TX	32.5774	-97.3578
Crowley Lake	CA	37.5687	-118.7464
Crown	OH	38.5897	-82.2973
Crown	PA	41.3939	-79.2638
Crown College	MN	44.8847	-93.7435
Crown Heights	NY	41.6417	-73.9287
Crown Point	AK	60.4267	-149.353
Crown Point	IN	41.4091	-87.347
Crownpoint	NM	35.7343	-108.1554
Crownsville	MD	39.0225	-76.5904
Crows Landing	CA	37.3944	-121.0752
Crows Nest	IN	39.8565	-86.1691
Croydon	PA	40.0903	-74.8967
Crozet	VA	38.0649	-78.697
Crozier	AZ	35.4228	-113.6486
Crucible	PA	39.9479	-79.9666
Cruger	MS	33.323	-90.2355
Crugers	NY	41.2313	-73.9258
Crum	WV	37.9095	-82.447
Crump	TN	35.2249	-88.3308
Crumpler	WV	37.4262	-81.3313
Crumpton	MD	39.2332	-75.922
Cruzville	NM	33.811	-108.6677
Crystal	MI	43.259	-84.9319
Crystal	MN	45.0373	-93.3595
Crystal	MO	38.2228	-90.3815
Crystal	ND	48.5981	-97.6686
Crystal	NM	36.03	-108.9892
Crystal	TX	28.6907	-99.8271
Crystal Bay	NV	39.2304	-120.0022
Crystal Beach	AZ	34.5714	-114.3926
Crystal Beach	NY	42.8098	-77.2583
Crystal Downs Country Club	MI	44.7014	-86.2309
Crystal Falls	MI	46.0902	-88.3214
Crystal Lake	CT	41.933	-72.3813
Crystal Lake	FL	28.036	-81.8996
Crystal Lake	IA	43.223	-93.7927
Crystal Lake	IL	42.2332	-88.3344
Crystal Lake Park	MO	38.6212	-90.4321
Crystal Lakes	MO	39.3583	-94.1867
Crystal Lakes	OH	39.8883	-84.023
Crystal Lawns	IL	41.5685	-88.1639
Crystal Mountain	MI	44.5243	-86.0022
Crystal River	FL	28.8955	-82.6019
Crystal Rock	OH	41.4478	-82.8419
Crystal Springs	AR	34.5248	-93.3336
Crystal Springs	FL	28.1836	-82.1529
Crystal Springs	MS	31.99	-90.3553
Cuartelez	NM	35.9928	-106.0197
Cuba	AL	32.4407	-88.3748
Cuba	IL	40.4936	-90.1934
Cuba	KS	39.8023	-97.4574
Cuba	MO	38.0671	-91.4057
Cuba	NM	36.0146	-106.968
Cuba	NY	42.2183	-78.2752
Cuba	WI	42.6036	-90.4318
Cubero	NM	35.0905	-107.5261
Cucumber	WV	37.2786	-81.6241
Cudahy	CA	33.964	-118.1826
Cudahy	WI	42.9467	-87.864
Cudjoe Key	FL	24.6788	-81.4997
Cuero	TX	29.1027	-97.2871
Cuevitas	TX	26.2566	-98.5776
Culbertson	MT	48.1448	-104.5181
Culbertson	NE	40.2242	-100.8396
Culdesac	ID	46.3749	-116.6701
Culebra	PR	18.3103	-65.3027
Cullen	LA	32.9677	-93.4465
Cullison	KS	37.6303	-98.9053
Cullman	AL	34.1769	-86.8407
Culloden	GA	32.8649	-84.094
Culloden	WV	38.4151	-82.0707
Cullom	IL	40.8784	-88.2698
Cullomburg	AL	31.7131	-88.2918
Cullowhee	NC	35.3097	-83.1815
Culp	PA	40.5825	-78.2633
Culpeper	VA	38.4703	-77.9998
Culver	CA	34.0058	-118.3968
Culver	IN	41.2166	-86.4243
Culver	KS	38.9702	-97.7591
Culver	OR	44.5234	-121.211
Cumberland	IA	41.2732	-94.8705
Cumberland	IN	39.7868	-85.9446
Cumberland	KY	36.987	-82.9961
Cumberland	MD	39.6519	-78.7584
Cumberland	OH	39.8533	-81.6587
Cumberland	OK	34.0587	-96.5924
Cumberland	TN	36.3797	-87.6399
Cumberland	VA	37.4987	-78.2575
Cumberland	WI	45.5361	-92.0248
Cumberland Center	ME	43.7947	-70.2441
Cumberland Gap	TN	36.5974	-83.6658
Cumberland Head	NY	44.7177	-73.398
Cumberland Hill	RI	41.975	-71.46
Cumberland-Hesstown	NJ	39.3622	-74.9145
Cumbola	PA	40.7138	-76.1432
Cumby	TX	33.1351	-95.8385
Cumings	TX	29.5853	-95.7954
Cumming	GA	34.2061	-84.1338
Cumming	IA	41.4847	-93.7619
Cumminsville	NY	42.5705	-77.7189
Cunard	WV	37.9995	-81.0402
Cundiyo	NM	35.9608	-105.9009
Cuney	TX	32.0374	-95.4147
Cunningham	KS	37.6446	-98.4311
Cunningham	KY	36.9123	-88.8872
Cupertino	CA	37.3194	-122.045
Curdsville	KY	37.7361	-87.3324
Curlew	IA	42.9797	-94.7378
Curlew	WA	48.8777	-118.6045
Curlew Lake	WA	48.7329	-118.6682
Curran	IL	39.742	-89.7784
Currie	MN	44.0705	-95.6669
Curryville	MO	39.3457	-91.3415
Curryville	PA	40.2759	-78.338
Curtice	OH	41.616	-83.3743
Curtis	NE	40.6336	-100.5113
Curtiss	WI	44.9528	-90.4396
Curtisville	PA	40.6497	-79.8492
Curwensville	PA	40.9729	-78.5186
Cushing	IA	42.4651	-95.6757
Cushing	NE	41.2948	-98.3693
Cushing	OK	35.9797	-96.7618
Cushing	TX	31.8119	-94.8417
Cushman	AR	35.8658	-91.7781
Cusick	WA	48.3285	-117.2925
Cusseta	AL	32.7876	-85.3058
Cusseta-Chattahoochee County	GA	32.3474	-84.788
Custar	OH	41.2846	-83.8438
Custer	MI	43.9511	-86.2196
Custer	MT	46.1292	-107.5555
Custer	OK	35.6638	-98.8869
Custer	SD	43.7667	-103.5996
Custer	WA	48.9128	-122.637
Custer Park	IL	41.2427	-88.1295
Cut Bank	MT	48.6341	-112.3301
Cut Off	LA	29.5163	-90.3297
Cut and Shoot	TX	30.3355	-95.3451
Cutchogue	NY	41.0212	-72.487
Cuthbert	GA	31.7707	-84.7936
Cutler	CA	36.5247	-119.2888
Cutler	IL	38.0325	-89.5676
Cutler	IN	40.4744	-86.5252
Cutler Bay	FL	25.5761	-80.334
Cutlerville	MI	42.8387	-85.6728
Cutten	CA	40.7657	-124.1445
Cutter	AZ	33.3584	-110.6593
Cuyahoga Falls	OH	41.1829	-81.553
Cuyahoga Heights	OH	41.4362	-81.6537
Cuyama	CA	34.9311	-119.6149
Cuyamungue	NM	35.8648	-106.0096
Cuyamungue Grant	NM	35.8464	-105.9949
Cuylerville	NY	42.7777	-77.8738
Cuyuna	MN	46.5067	-93.9197
Cygnet	OH	41.2412	-83.6441
Cylinder	IA	43.0902	-94.5512
Cynthiana	IN	38.1873	-87.7085
Cynthiana	KY	38.383	-84.3018
Cynthiana	OH	39.1736	-83.3485
Cypress	CA	33.8185	-118.0383
Cypress	IL	37.3657	-89.0189
Cypress Gardens	FL	28.0035	-81.6906
Cypress Lake	FL	26.5393	-81.8994
Cypress Landing	NC	35.4976	-77.0547
Cypress Quarters	FL	27.2477	-80.8098
Cyr	MT	47.0003	-114.5877
Cyril	OK	34.8985	-98.2029
Cyrus	MN	45.6148	-95.7382
César Chávez	TX	26.3118	-98.1116
D'Hanis	TX	29.329	-99.2687
D'Iberville	MS	30.4435	-88.8954
D'Lo	MS	31.987	-89.9011
DISH	TX	33.1287	-97.3079
Dacoma	OK	36.6596	-98.5635
Dacono	CO	40.0635	-104.9468
Dacula	GA	33.982	-83.9011
Dacusville	SC	34.9343	-82.5605
Dade	FL	28.3559	-82.1934
Dade City North	FL	28.3841	-82.1943
Dadeville	AL	32.8261	-85.7762
Dadeville	MO	37.4797	-93.6737
Daggett	MI	45.462	-87.6047
Dagsboro	DE	38.5462	-75.2458
Daguao	PR	18.2217	-65.6798
Dahlen	ND	48.1588	-97.9324
Dahlgren	IL	38.1981	-88.6847
Dahlgren	VA	38.342	-77.0643
Dahlgren Center	VA	38.3363	-77.0285
Dahlonega	GA	34.5299	-83.9796
Dailey	WV	38.7969	-79.8967
Daingerfield	TX	33.0305	-94.7259
Daisetta	TX	30.1147	-94.6416
Daisy	AR	34.2359	-93.7392
Daisy	GA	32.151	-81.836
Daisytown	PA	40.3201	-78.9037
Dakota	IA	42.7238	-94.1971
Dakota	IL	42.3879	-89.5266
Dakota	MN	43.9115	-91.3614
Dakota	NE	42.4181	-96.4207
Dakota Dunes	SD	42.4903	-96.484
Dakota Ridge	CO	39.6192	-105.1351
Dale	IN	38.1849	-86.9704
Dale	OK	35.3842	-97.0434
Dale	PA	40.3122	-78.9051
Dale	SC	32.5554	-80.7016
Dale	VA	38.6498	-77.3459
Dale	WI	44.2757	-88.673
Dales	CA	40.318	-122.0538
Daleville	AL	31.2915	-85.7117
Daleville	IN	40.1189	-85.5562
Daleville	VA	37.4145	-79.9138
Dalhart	TX	36.0574	-102.5122
Dallas	GA	33.9165	-84.8408
Dallas	IL	40.6353	-91.1643
Dallas	NC	35.3179	-81.1832
Dallas	OR	44.9221	-123.3129
Dallas	PA	41.3315	-75.9729
Dallas	SD	43.2378	-99.5175
Dallas	TX	32.7933	-96.7665
Dallas	WI	45.2582	-91.8146
Dallas Center	IA	41.6855	-93.9807
Dallastown	PA	39.8997	-76.6409
Dallesport	WA	45.6316	-121.1689
Dalmatia	PA	40.6489	-76.9042
Dalton	GA	34.7679	-84.9728
Dalton	IL	39.717	-88.807
Dalton	MN	46.1739	-95.9155
Dalton	MO	39.3976	-92.9921
Dalton	NE	41.4082	-102.9708
Dalton	NY	42.5422	-77.9519
Dalton	OH	40.7996	-81.7037
Dalton	PA	41.5376	-75.7383
Dalton	WI	43.6564	-89.2076
Dalton Gardens	ID	47.7334	-116.7679
Dalworthington Gardens	TX	32.6863	-97.1551
Daly	CA	37.6862	-122.4687
Dalzell	IL	41.3565	-89.1734
Dalzell	SC	34.0203	-80.4329
Damar	KS	39.3192	-99.5845
Damariscotta	ME	44.0172	-69.5202
Damascus	AR	35.3671	-92.4107
Damascus	GA	31.2985	-84.7172
Damascus	MD	39.271	-77.1968
Damascus	OH	40.9062	-80.9493
Damascus	OR	45.4264	-122.443
Damascus	VA	36.6327	-81.7894
Dames Quarter	MD	38.1729	-75.89
Damiansville	IL	38.5088	-89.615
Dammeron Valley	UT	37.3042	-113.6659
Damon	TX	29.2832	-95.7408
Dana	IA	42.1072	-94.2383
Dana	IL	40.9565	-88.95
Dana	IN	39.8073	-87.4945
Dana	NC	35.3206	-82.3611
Dana Point	CA	33.4755	-117.6931
Danbury	CT	41.3987	-73.4781
Danbury	IA	42.2364	-95.7216
Danbury	NC	36.411	-80.2117
Danbury	NE	40.0377	-100.4051
Danbury	TX	29.2274	-95.3462
Danbury	WI	46.0095	-92.3763
Danby	NY	42.3566	-76.4668
Danby	VT	43.3437	-72.9946
Dancyville	TN	35.4067	-89.297
Dandridge	TN	36.0301	-83.4298
Dane	WI	43.2461	-89.4996
Danforth	IL	40.822	-87.9778
Danforth	ME	45.6596	-67.8683
Dania Beach	FL	26.0572	-80.1646
Daniel	UT	40.4667	-111.4095
Daniel	WY	42.8657	-110.0765
Daniels	WV	37.7221	-81.1301
Daniels Farm	CT	41.2769	-73.2123
Danielson	CT	41.8071	-71.8844
Danielsville	GA	34.1256	-83.2161
Dannebrog	NE	41.1186	-98.5457
Dannemora	NY	44.7197	-73.7185
Dansville	MI	42.5555	-84.3025
Dansville	NY	42.5625	-77.6969
Dante	SD	43.04	-98.1855
Dante	VA	36.9847	-82.2836
Danube	MN	44.791	-95.1029
Danvers	IL	40.53	-89.1751
Danvers	MA	42.5742	-70.9505
Danvers	MN	45.2814	-95.756
Danvers	MT	47.2283	-109.7131
Danville	AR	35.0525	-93.3912
Danville	CA	37.8121	-121.9698
Danville	GA	32.606	-83.2461
Danville	IA	40.86	-91.3145
Danville	IL	40.1426	-87.6107
Danville	IN	39.7588	-86.4953
Danville	KS	37.286	-97.8921
Danville	KY	37.6393	-84.776
Danville	MD	39.5102	-78.9175
Danville	MO	38.9122	-91.5298
Danville	OH	40.4471	-82.2609
Danville	PA	40.9617	-76.612
Danville	VA	36.5833	-79.4081
Danville	VT	44.4103	-72.1416
Danville	WA	48.9936	-118.5069
Danville	WV	38.0801	-81.834
Danwood	SC	34.0903	-79.7695
Daphne	AL	30.6261	-87.8818
Daphnedale Park	CA	41.5069	-120.5481
Darby	MT	46.0245	-114.1797
Darby	PA	39.921	-75.2611
Darbydale	OH	39.8558	-83.1749
Darbyville	OH	39.696	-83.1137
Dardanelle	AR	35.2263	-93.1659
Darden	TN	35.6384	-88.2261
Dardenne Prairie	MO	38.7411	-90.7154
Darfur	MN	44.0535	-94.8377
Dargan	MD	39.3767	-77.734
Darien	GA	31.3435	-81.4241
Darien	IL	41.7457	-87.9815
Darien	WI	42.6007	-88.7128
Darien Downtown	CT	41.0767	-73.4697
Darling	MS	34.3591	-90.2754
Darlington	IN	40.1073	-86.7767
Darlington	MD	39.6424	-76.2035
Darlington	MO	40.198	-94.3997
Darlington	PA	40.8103	-80.4234
Darlington	SC	34.3014	-79.8672
Darlington	WI	42.6766	-90.1201
Darmstadt	IL	38.3187	-89.7292
Darmstadt	IN	38.0914	-87.5768
Darnestown	MD	39.0887	-77.3118
Darrington	WA	48.2588	-121.6078
Darrouzett	TX	36.4453	-100.3229
Darrow	LA	30.1212	-90.9843
Darrtown	OH	39.4975	-84.669
Darwin	CA	36.2688	-117.589
Darwin	MN	45.0985	-94.4225
Dash Point	WA	47.3125	-122.414
Dasher	GA	30.7423	-83.2225
Dassel	MN	45.0849	-94.317
Dateland	AZ	32.8209	-113.5422
Datil	NM	34.1389	-107.8413
Datto	AR	36.3925	-90.7285
Dauberville	PA	40.4608	-75.9951
Daufuskie Island	SC	32.1105	-80.8571
Dauphin	PA	40.3683	-76.9302
Dauphin Island	AL	30.2509	-88.1713
Davenport	CA	37.0178	-122.1879
Davenport	FL	28.1612	-81.6108
Davenport	IA	41.5568	-90.6039
Davenport	ND	46.7149	-97.0655
Davenport	NE	40.3123	-97.8115
Davenport	OK	35.7094	-96.7642
Davenport	WA	47.655	-118.1519
Davenport Center	NY	42.4451	-74.9112
Davey	NE	40.9838	-96.6692
David	NE	41.2533	-97.1264
Davidson	NC	35.4807	-80.8209
Davidson	OK	34.2421	-99.0781
Davidsville	PA	40.2348	-78.9356
Davie	FL	26.0792	-80.283
Davis	CA	38.5561	-121.7378
Davis	IA	40.64	-93.8126
Davis	IL	42.4216	-89.4149
Davis	NC	34.7909	-76.4686
Davis	OK	34.4294	-97.1744
Davis	SD	43.2595	-96.9945
Davis	WV	39.1268	-79.4625
Davis Junction	IL	42.1146	-89.0903
Davisboro	GA	32.9814	-82.6036
Davison	MI	43.0318	-83.5187
Daviston	AL	33.0568	-85.6343
Daviston	SC	33.8862	-79.3718
Davy	WV	37.4776	-81.6419
Dawn	MO	39.6713	-93.6341
Dawson	GA	31.7719	-84.4435
Dawson	IA	41.8431	-94.2203
Dawson	IL	39.853	-89.4619
Dawson	MD	39.4771	-78.9452
Dawson	MN	44.929	-96.0504
Dawson	ND	46.8679	-99.7536
Dawson	NE	40.1309	-95.8301
Dawson	PA	40.0472	-79.6569
Dawson	TX	31.8946	-96.7147
Dawson Springs	KY	37.1742	-87.6886
Dawsonville	GA	34.4337	-84.1244
Day	FL	30.1984	-83.2873
Day Heights	OH	39.1755	-84.2275
Day Valley	CA	37.0254	-121.8559
Daykin	NE	40.3217	-97.2983
Days Creek	OR	42.9705	-123.1657
Dayton	AL	32.351	-87.6416
Dayton	IA	42.2622	-94.0711
Dayton	ID	42.1112	-111.9846
Dayton	IL	41.3915	-88.7992
Dayton	IN	40.3752	-86.774
Dayton	KY	39.1123	-84.4628
Dayton	MN	45.1891	-93.4716
Dayton	MT	47.8649	-114.2768
Dayton	NJ	40.3779	-74.5078
Dayton	NV	39.2716	-119.5449
Dayton	OH	39.7847	-84.1996
Dayton	OR	45.2199	-123.0781
Dayton	PA	40.8812	-79.2411
Dayton	TN	35.4954	-85.0087
Dayton	TX	30.0132	-94.936
Dayton	VA	38.4173	-78.9411
Dayton	WA	46.3168	-117.9768
Dayton	WY	44.8734	-107.2624
Dayton Lakes	TX	30.1436	-94.8158
Daytona Beach	FL	29.1907	-81.0971
Daytona Beach Shores	FL	29.1713	-80.9807
Dayville	CT	41.8442	-71.8824
Dayville	OR	44.4668	-119.5322
Dazey	ND	47.1884	-98.2007
De Beque	CO	39.31	-108.205
De Borgia	MT	47.3701	-115.321
De Graff	MN	45.2599	-95.4684
De Graff	OH	40.3127	-83.9166
De Kalb	MO	39.5883	-94.9236
De Kalb	MS	32.7731	-88.6561
De Kalb	TX	33.5074	-94.6165
De Lamere	ND	46.2668	-97.3333
De Land	IL	40.1218	-88.6435
De Leon	TX	32.1114	-98.5352
De Leon Springs	FL	29.1172	-81.3516
De Pere	WI	44.431	-88.0799
De Pue	IL	41.3296	-89.3037
De Queen	AR	34.0422	-94.3421
De Smet	ID	47.141	-116.9114
De Smet	SD	44.3861	-97.5497
De Soto	GA	31.9548	-84.0636
De Soto	IA	41.5378	-94.01
De Soto	IL	37.8157	-89.227
De Soto	KS	38.9723	-94.9511
De Soto	MO	38.1411	-90.5608
De Soto	MS	31.9668	-88.7239
De Soto	WI	43.4291	-91.1963
De Tour	MI	45.983	-83.9132
De Valls Bluff	AR	34.7859	-91.4611
De Witt	IL	40.1846	-88.7853
De Witt	MO	39.3849	-93.2199
De Witt	NE	40.3949	-96.9218
De Witt	NY	43.0281	-76.0864
DeBary	FL	28.8814	-81.3243
DeBordieu Colony	SC	33.3706	-79.1758
DeCordova	TX	32.4291	-97.6931
DeForest	WI	43.2273	-89.3457
DeFuniak Springs	FL	30.7125	-86.1197
DeKalb	IL	41.9289	-88.7464
DeKalb Junction	NY	44.5121	-75.2977
DeLand	FL	29.0227	-81.2865
DeLand Southwest	FL	29.0077	-81.3113
DeLisle	MS	30.3824	-89.2757
DeMotte	IN	41.1993	-87.1955
DeQuincy	LA	30.449	-93.4457
DeRidder	LA	30.845	-93.2952
DeRuyter	NY	42.7587	-75.8867
DeSales University	PA	40.5382	-75.3781
DeSoto	TX	32.5993	-96.8629
DeWitt	AR	34.2874	-91.3383
DeWitt	IA	41.8227	-90.5441
DeWitt	MI	42.8388	-84.5838
Deadwood	SD	44.387	-103.7207
Deal	NJ	40.2497	-73.9975
Deal Island	MD	38.1528	-75.94
Deale	MD	38.7861	-76.5407
Dean	TX	33.9162	-98.4014
Deans	NJ	40.4032	-74.5153
Deanville	TX	30.4284	-96.7576
Dearborn	MI	42.3131	-83.2115
Dearborn	MO	39.5251	-94.772
Dearborn Heights	MI	42.3357	-83.2888
Dearing	GA	33.4152	-82.3865
Dearing	KS	37.0534	-95.6954
Deary	ID	46.8006	-116.5574
Deatsville	AL	32.589	-86.3891
Deaver	WY	44.889	-108.596
Decatur	AL	34.573	-86.9899
Decatur	AR	36.3485	-94.458
Decatur	GA	33.7711	-84.2958
Decatur	IA	40.7427	-93.8328
Decatur	IL	39.856	-88.9337
Decatur	IN	40.8289	-84.9278
Decatur	MI	42.1077	-85.975
Decatur	MS	32.434	-89.1112
Decatur	NE	42.0059	-96.2483
Decatur	TN	35.5291	-84.7933
Decatur	TX	33.2259	-97.587
Decaturville	TN	35.5819	-88.1195
Decherd	TN	35.2159	-86.0747
Decker	IN	38.5185	-87.5241
Deckerville	MI	43.5265	-82.742
Declo	ID	42.5196	-113.6287
Decorah	IA	43.3016	-91.7848
Dedham	IA	41.9084	-94.8233
Dedham	MA	42.2469	-71.1795
Deemston	PA	40.0273	-80.0334
Deenwood	GA	31.2468	-82.3657
Deep Creek	VA	37.7599	-75.7527
Deep River	IA	41.5816	-92.3729
Deep River	WA	46.3536	-123.7049
Deep River Center	CT	41.3789	-72.4405
Deep Run	NC	35.1414	-77.7162
Deep Water	WV	38.1204	-81.2534
Deephaven	MN	44.932	-93.5291
Deepstep	GA	33.0158	-82.9651
Deepwater	MO	38.2592	-93.7751
Deer	AR	35.828	-93.2196
Deer Canyon	NM	34.4236	-106.284
Deer Creek	AZ	34.0688	-111.3518
Deer Creek	IL	40.6295	-89.3317
Deer Creek	IN	40.615	-86.3904
Deer Creek	MN	46.3897	-95.3208
Deer Creek	OK	36.8067	-97.5195
Deer Grove	IL	41.6097	-89.6866
Deer Island	OR	45.933	-122.8498
Deer Lake	PA	39.8473	-79.5895
Deer Lick	OK	36.4595	-94.7468
Deer Lodge	MT	46.3983	-112.7332
Deer Park	AL	31.2184	-88.328
Deer Park	CA	38.5352	-122.4702
Deer Park	IL	42.1663	-88.0862
Deer Park	MD	39.424	-79.326
Deer Park	NY	40.7614	-73.3217
Deer Park	OH	39.2039	-84.3978
Deer Park	TX	29.6873	-95.1159
Deer Park	WA	47.9642	-117.4398
Deer Park	WI	45.1885	-92.3887
Deer River	MN	47.3391	-93.7928
Deer Trail	CO	39.617	-104.0439
Deercroft	NC	34.9571	-79.4331
Deerfield	IL	42.1661	-87.8525
Deerfield	KS	37.9819	-101.1332
Deerfield	MA	42.5479	-72.6024
Deerfield	MI	41.8902	-83.7789
Deerfield	MO	37.8387	-94.5077
Deerfield	VA	38.1946	-79.413
Deerfield	WI	43.0492	-89.0762
Deerfield Beach	FL	26.3117	-80.1254
Deerfield Colony	MT	47.2571	-109.6769
Deerfield Colony	SD	45.5874	-98.8995
Deerfield Street	NJ	39.5164	-75.244
Deering	AK	66.0695	-162.7646
Deering	MO	36.1916	-89.8842
Deering	ND	48.3958	-101.0498
Deersville	OH	40.3083	-81.188
Deerwood	MN	46.4673	-93.8985
Deerwood	TX	30.3153	-95.3014
Deferiet	NY	44.0365	-75.6824
Defiance	IA	41.825	-95.3401
Defiance	MO	38.6328	-90.7846
Defiance	OH	41.281	-84.3658
Defiance	PA	40.1599	-78.2318
Dekorra	WI	43.4539	-89.4603
Del	OK	35.4483	-97.4408
Del Aire	CA	33.9167	-118.3693
Del Carmen	PR	18.4678	-66.8489
Del Dios	CA	33.0757	-117.119
Del Mar	CA	32.9639	-117.2598
Del Mar Heights	TX	26.0566	-97.4236
Del Monte Forest	CA	36.5838	-121.9467
Del Muerto	AZ	36.1874	-109.4359
Del Norte	CO	37.678	-106.353
Del Rey	CA	36.6565	-119.5981
Del Rey Oaks	CA	36.5897	-121.8295
Del Rio	CA	37.7459	-121.0093
Del Rio	TX	29.373	-100.8819
Del Sol	TX	28.0132	-97.5202
Delacroix	LA	29.7624	-89.7895
Delafield	WI	43.0674	-88.3888
Delano	CA	35.7664	-119.2642
Delano	MN	45.0384	-93.793
Delano	PA	40.8404	-76.067
Delano	TN	35.2565	-84.5617
Delanson	NY	42.7481	-74.1824
Delaplaine	AR	36.2304	-90.7256
Delavan	IL	40.371	-89.5461
Delavan	MN	43.7677	-94.0174
Delavan	WI	42.6305	-88.6298
Delavan Lake	WI	42.5989	-88.6245
Delaware	DE	39.5738	-75.5946
Delaware	IA	42.4721	-91.3383
Delaware	IN	39.1457	-85.206
Delaware	NJ	40.8928	-75.0694
Delaware	OH	40.2865	-83.0749
Delaware	OK	36.779	-95.6425
Delaware Park	NJ	40.7051	-75.1883
Delaware Water Gap	PA	40.9679	-75.1338
Delbarton	WV	37.7052	-82.1861
Delcambre	LA	29.9511	-91.9917
Delco	NC	34.3188	-78.2267
Delevan	NY	42.4913	-78.4796
Delft Colony	CA	36.5138	-119.4465
Delhi	CA	37.4306	-120.7759
Delhi	IA	42.4337	-91.3259
Delhi	LA	32.4528	-91.49
Delhi	MN	44.598	-95.2134
Delhi	NY	42.2774	-74.9155
Delhi Hills	OH	39.0871	-84.6176
Delia	KS	39.2394	-95.965
Delight	AR	34.0295	-93.5066
Dell	AR	35.8572	-90.0341
Dell	MT	44.7268	-112.6969
Dell	TX	31.9349	-105.1998
Dell Rapids	SD	43.8248	-96.7146
Delleker	CA	39.8133	-120.4897
Dellrose	TN	35.1158	-86.8035
Dellroy	OH	40.5554	-81.1995
Dellview	NC	35.3866	-81.4127
Dellwood	MN	45.0988	-92.9676
Dellwood	MO	38.7563	-90.2766
Dellwood	WI	43.9451	-89.928
Delmar	DE	38.4725	-75.5439
Delmar	IA	41.9989	-90.6079
Delmar	MD	38.4421	-75.5604
Delmita	TX	26.6852	-98.4231
Delmont	NJ	39.2152	-74.9494
Delmont	PA	40.4144	-79.5729
Delmont	SD	43.2666	-98.1592
Deloit	IA	42.0972	-95.3173
Delphi	IN	40.5834	-86.6668
Delphos	IA	40.6632	-94.3396
Delphos	KS	39.2746	-97.7649
Delphos	OH	40.8466	-84.3365
Delray Beach	FL	26.4559	-80.0904
Delshire	OH	39.0885	-84.5951
Delta	AL	33.4405	-85.6759
Delta	CO	38.7574	-108.088
Delta	IA	41.3228	-92.3306
Delta	LA	32.3222	-90.9585
Delta	MO	37.1975	-89.7392
Delta	MS	33.0739	-90.7925
Delta	OH	41.5761	-84.0096
Delta	PA	39.7267	-76.3271
Delta	UT	39.3633	-112.5438
Delta Junction	AK	64.0573	-145.7
Deltana	AK	63.7893	-145.3516
Deltaville	VA	37.5513	-76.3278
Delton	MI	42.4946	-85.4132
Deltona	FL	28.9051	-81.211
Delway	NC	34.819	-78.2153
Demarest	NJ	40.9541	-73.9549
Deming	NM	32.2631	-107.7525
Deming	WA	48.8304	-122.2361
Demopolis	AL	32.4997	-87.8267
Demorest	GA	34.5635	-83.5423
Denair	CA	37.5254	-120.7974
Denali Park	AK	63.573	-148.6737
Dendron	VA	37.0364	-76.9241
Denham	MN	46.3617	-92.9415
Denham Springs	LA	30.4743	-90.959
Denhoff	ND	47.4833	-100.2623
Denio	NV	41.9889	-118.6375
Denison	IA	42.0164	-95.3529
Denison	KS	39.3938	-95.6285
Denison	TX	33.7669	-96.5807
Denmark	IA	40.7343	-91.3384
Denmark	SC	33.3137	-81.1338
Denmark	WI	44.3493	-87.8312
Dennard	AR	35.7479	-92.55
Dennehotso	AZ	36.829	-109.8757
Denning	AR	35.4252	-93.7568
Dennis	KS	37.3486	-95.4031
Dennis	MA	41.7302	-70.1974
Dennis	MS	34.5589	-88.2303
Dennis	OK	36.5473	-94.8769
Dennis	TX	32.6079	-97.9376
Dennis Acres	MO	37.0465	-94.5044
Dennis Port	MA	41.6681	-70.137
Dennison	MN	44.4088	-93.0303
Dennison	OH	40.3977	-81.3273
Dennisville	NJ	39.2066	-74.8184
Dent	MN	46.5532	-95.7186
Dent	OH	39.1915	-84.6601
Denton	GA	31.7201	-82.6922
Denton	KS	39.7319	-95.2695
Denton	MD	38.8794	-75.8245
Denton	MO	36.0905	-89.8915
Denton	MT	47.3222	-109.9482
Denton	NC	35.638	-80.1102
Denton	NE	40.7392	-96.846
Denton	TX	33.2174	-97.1413
Dentsville	SC	34.0755	-80.9552
Denver	CO	39.7619	-104.8811
Denver	IA	42.6682	-92.3339
Denver	IN	40.8648	-86.0771
Denver	MO	40.3989	-94.3233
Denver	NC	35.5456	-81.0447
Denver	PA	40.2341	-76.1412
Denver	TX	32.9679	-102.8322
Depauville	NY	44.1424	-76.0452
Depauw	IN	38.3327	-86.2216
Depew	NY	42.9118	-78.7044
Depew	OK	35.8014	-96.5111
Depoe Bay	OR	44.8091	-124.0597
Deport	TX	33.5291	-95.3174
Deposit	NY	42.0642	-75.4229
Deputy	IN	38.7951	-85.6527
Derby	CO	39.8408	-104.9163
Derby	CT	41.3261	-73.0826
Derby	IA	40.9303	-93.4565
Derby	KS	37.5596	-97.2558
Derby	OH	39.764	-83.2068
Derby Acres	CA	35.244	-119.6038
Derby Center	VT	44.9546	-72.1362
Derby Line	VT	44.9987	-72.1073
Dering Harbor	NY	41.0922	-72.3413
Derma	MS	33.8589	-89.2878
Dermott	AR	33.5262	-91.4323
Derry	NH	42.8876	-71.282
Derry	PA	40.3334	-79.3011
Derwood	MD	39.1141	-77.1502
Des Allemands	LA	29.8154	-90.4705
Des Arc	AR	34.9784	-91.5068
Des Arc	MO	37.2832	-90.6361
Des Lacs	ND	48.2569	-101.5637
Des Moines	IA	41.5726	-93.6102
Des Moines	NM	36.7613	-103.8341
Des Moines	WA	47.3887	-122.3176
Des Peres	MO	38.5984	-90.4453
Des Plaines	IL	42.0344	-87.9011
Descanso	CA	32.8696	-116.6279
Deschutes River Woods	OR	43.9874	-121.3591
Deseret	UT	39.2876	-112.6511
Desert Aire	WA	46.6942	-119.9291
Desert Center	CA	33.7378	-115.3666
Desert Edge	CA	33.9223	-116.4401
Desert Hills	AZ	34.5465	-114.378
Desert Hot Springs	CA	33.9576	-116.5423
Desert Palms	CA	33.7791	-116.2982
Desert Shores	CA	33.4038	-116.0392
Desert View Highlands	CA	34.5903	-118.1535
Desha	AR	35.7305	-91.6856
Deshler	NE	40.1399	-97.7237
Deshler	OH	41.2078	-83.9059
Desloge	MO	37.8751	-90.5191
Desoto Acres	FL	27.3826	-82.518
Desoto Lakes	FL	27.3805	-82.499
Despard	WV	39.2874	-80.3158
Destin	FL	30.4044	-86.4714
Destrehan	LA	29.9721	-90.3542
Detmold	MD	39.5574	-78.9911
Detroit	AL	34.0274	-88.1678
Detroit	IL	39.6202	-90.6759
Detroit	KS	38.936	-97.1269
Detroit	MI	42.383	-83.1022
Detroit	OR	44.7338	-122.1517
Detroit	TX	33.6602	-95.2664
Detroit Beach	MI	41.9311	-83.3283
Detroit Lakes	MN	46.8076	-95.8466
Devens	MA	42.5434	-71.614
Devers	TX	30.0287	-94.586
Deville	LA	31.3449	-92.1418
Devils Lake	ND	48.1126	-98.8748
Devine	TX	29.1458	-98.905
Devol	OK	34.1954	-98.5882
Devola	OH	39.4746	-81.4714
Devon	KS	37.9222	-94.8153
Devon	PA	40.0489	-75.4268
Dewar	OK	35.4579	-95.9491
Dewart	PA	41.1099	-76.8707
Deweese	NE	40.3547	-98.1392
Dewey	IL	40.3193	-88.2834
Dewey	MT	45.7754	-112.8529
Dewey	OK	36.7904	-95.9337
Dewey Beach	DE	38.6957	-75.0752
Dewey-Humboldt	AZ	34.5174	-112.2497
Deweyville	TX	30.2998	-93.773
Deweyville	UT	41.693	-112.0883
Dewy Rose	GA	34.1715	-82.9427
Dexter	GA	32.4332	-83.0591
Dexter	IA	41.5154	-94.2276
Dexter	KS	37.1796	-96.716
Dexter	KY	36.7394	-88.296
Dexter	ME	45.0162	-69.2947
Dexter	MI	42.3323	-83.881
Dexter	MN	43.7194	-92.7017
Dexter	MO	36.7928	-89.963
Dexter	NM	33.1948	-104.3689
Dexter	NY	44.0112	-76.043
Dexter	OH	39.6593	-81.4744
Dexter	OR	43.9223	-122.8277
Di Giorgio	CA	35.2491	-118.8442
Diablo	CA	37.8408	-121.9565
Diablo Grande	CA	37.399	-121.2635
Diablock	KY	37.2285	-83.171
Diagonal	IA	40.8109	-94.3419
Diamond	AR	36.4576	-92.911
Diamond	IL	41.2852	-88.2507
Diamond	MO	36.9971	-94.3154
Diamond Bar	CA	34.0016	-117.8176
Diamond Beach	NJ	38.9593	-74.8529
Diamond Bluff	WI	44.6489	-92.6189
Diamond Ridge	AK	59.7024	-151.5546
Diamond Springs	CA	38.692	-120.8387
Diamondhead	MS	30.3821	-89.3502
Diamondhead Lake	IA	41.5546	-94.26
Diamondville	WY	41.777	-110.5352
Diaperville	WI	46.6048	-90.7135
Diaz	AR	35.6488	-91.2589
Dibble	OK	35.0197	-97.6271
Diboll	TX	31.1883	-94.7829
Dickens	IA	43.1338	-95.0222
Dickens	TX	33.6213	-100.8368
Dickerson	FL	30.4776	-87.069
Dickey	ND	46.5368	-98.4681
Dickeyville	WI	42.6247	-90.5913
Dickinson	ND	46.8928	-102.796
Dickinson	TX	29.4517	-95.0562
Dickson	OK	34.1902	-96.9988
Dickson	PA	41.4683	-75.6358
Dickson	TN	36.0633	-87.3688
Diehlstadt	MO	36.9593	-89.4323
Dierks	AR	34.12	-94.0173
Dieterich	IL	39.0603	-88.3814
Dietrich	ID	42.9128	-114.2663
Difficult Run	VA	38.9066	-77.3455
Diggins	MO	37.1737	-92.8515
Dighton	KS	38.481	-100.4664
Dike	IA	42.4641	-92.6256
Dilkon	AZ	35.3529	-110.3072
Dill	OK	35.2818	-99.1336
Dillard	GA	34.9715	-83.3812
Dillard	OR	43.1082	-123.4262
Diller	NE	40.1088	-96.9378
Dilley	OR	45.4917	-123.1223
Dilley	TX	28.6675	-99.1765
Dillingham	AK	59.0605	-158.5323
Dillon	CO	39.6259	-106.0437
Dillon	MT	45.2179	-112.6346
Dillon	SC	34.4245	-79.3676
Dillon Beach	CA	38.2435	-122.956
Dillonvale	OH	39.2173	-84.403
Dillsboro	IN	39.0184	-85.0528
Dillsboro	NC	35.3706	-83.2526
Dillsburg	PA	40.1115	-77.0325
Dillwyn	VA	37.5405	-78.4612
Dilworth	MN	46.8794	-96.6983
Dilworthtown	PA	39.9019	-75.5714
Dime Box	TX	30.355	-96.8231
Dimmitt	TX	34.5479	-102.3068
Dimock	SD	43.4774	-97.9871
Dimondale	MI	42.6507	-84.6455
Dinosaur	CO	40.2399	-109.0068
Dinuba	CA	36.5451	-119.3988
Dinwiddie	VA	37.085	-77.5865
Diomede	AK	65.7539	-168.9226
Disautel	WA	48.3445	-119.2301
Discovery Bay	CA	37.9081	-121.5972
Discovery Harbour	HI	19.0415	-155.6254
Disney	OK	36.4741	-95.0178
Disputanta	VA	37.1236	-77.2249
Distant	PA	40.9742	-79.3583
District Heights	MD	38.8589	-76.8884
Divernon	IL	39.5704	-89.6536
Divide	CO	38.945	-105.1619
Dividing Creek	NJ	39.2705	-75.1002
Dix	IL	38.4445	-88.946
Dix	NE	41.2343	-103.4867
Dix Hills	NY	40.8033	-73.3375
Dixfield	ME	44.538	-70.446
Dixie	GA	30.7884	-83.6681
Dixie	WA	46.1404	-118.1519
Dixie	WV	38.2509	-81.1943
Dixie Inn	LA	32.5968	-93.3322
Dixie Union	GA	31.3464	-82.4603
Dixmoor	IL	41.633	-87.6672
Dixon	CA	38.4475	-121.8242
Dixon	IA	41.7421	-90.7824
Dixon	IL	41.8448	-89.4765
Dixon	KY	37.5137	-87.6884
Dixon	MO	37.9953	-92.0959
Dixon	MT	47.3178	-114.3601
Dixon	NE	42.4154	-96.9948
Dixon	NM	36.1796	-105.891
Dixon	OK	35.161	-96.5184
Dixon	WY	41.0349	-107.5361
Dixon Lane-MeadowCreek	CA	37.3864	-118.4153
Dixonville	FL	30.9842	-87.0526
Dixonville	PA	40.7162	-79.0106
Dobbins	CA	39.3566	-121.2104
Dobbins Heights	NC	34.9069	-79.6933
Dobbs Ferry	NY	41.01	-73.8686
Dobson	NC	36.3926	-80.7237
Dock Junction	GA	31.2014	-81.5157
Doctor Phillips	FL	28.4433	-81.4905
Dodd	TX	33.5757	-96.0755
Doddsville	MS	33.6599	-90.5214
Dodge	AL	34.0433	-86.8855
Dodge	KS	37.7607	-100.0184
Dodge	ND	47.3053	-102.2024
Dodge	NE	41.7218	-96.8804
Dodge	OK	36.5789	-94.6385
Dodge	WI	44.1344	-91.5493
Dodge Center	MN	44.0285	-92.8522
Dodgeville	MI	47.0912	-88.5797
Dodgeville	WI	42.966	-90.1297
Dodgingtown	CT	41.3798	-73.3524
Dodson	LA	32.0791	-92.6586
Dodson	MT	48.3953	-108.2472
Dodson	TX	34.7654	-100.0204
Dodson Branch	TN	36.3149	-85.5322
Doe Run	MO	37.7455	-90.4999
Doe Valley	KY	37.9763	-86.1079
Doerun	GA	31.3228	-83.9165
Doffing	TX	26.2788	-98.3856
Dogtown	CA	38.2087	-121.1548
Dola	OH	40.7848	-83.6989
Dolan Springs	AZ	35.5905	-114.2852
Doland	SD	44.8945	-98.0999
Dolgeville	NY	43.1067	-74.78
Dollar Bay	MI	47.1273	-88.507
Dollar Point	CA	39.1896	-120.1094
Dollars Corner	WA	45.7802	-122.6
Dolliver	IA	43.4636	-94.6143
Dolores	CO	37.4746	-108.4994
Dolton	IL	41.6303	-87.5968
Dolton	SD	43.4911	-97.3848
Domino	TX	33.264	-94.111
Donahue	IA	41.6915	-90.6746
Donald	OR	45.2215	-122.8378
Donald	WA	46.4764	-120.3973
Donalds	SC	34.3745	-82.3432
Donaldson	AR	34.235	-92.9195
Donaldson	IN	41.3621	-86.4436
Donaldson	MN	48.5728	-96.8941
Donaldson	PA	40.6363	-76.4059
Donaldsonville	LA	30.0951	-90.9925
Donalsonville	GA	31.0397	-84.8784
Donegal	PA	40.112	-79.3808
Doney Park	AZ	35.2656	-111.519
Dongola	IL	37.3571	-89.165
Doniphan	MO	36.6234	-90.8219
Doniphan	NE	40.7743	-98.3713
Donna	TX	26.161	-98.0389
Donnellson	IA	40.6453	-91.5641
Donnellson	IL	39.0305	-89.4756
Donnelly	ID	44.7334	-116.0868
Donnelly	MN	45.6893	-96.0143
Donnelsville	OH	39.9154	-83.943
Donnybrook	ND	48.5077	-101.8871
Donora	PA	40.1795	-79.8624
Donovan	IL	40.8849	-87.6139
Donovan Estates	AZ	32.7094	-114.6781
Dooling	GA	32.23	-83.9289
Doolittle	MO	37.9417	-91.891
Doolittle	TX	26.3598	-98.1168
Dooms	VA	38.1001	-78.8502
Doon	IA	43.2793	-96.2331
Dora	AL	33.7281	-87.0813
Dora	AR	35.463	-94.4299
Dora	NM	33.9259	-103.3385
Dorado	PR	18.469	-66.2711
Doral	FL	25.816	-80.3576
Doran	MN	46.1851	-96.4856
Doran	VA	37.0959	-81.8319
Doraville	GA	33.9083	-84.2699
Dorchester	IL	39.0859	-89.8877
Dorchester	NE	40.648	-97.1154
Dorchester	NJ	39.2699	-74.9713
Dorchester	TX	33.5313	-96.6891
Dorchester	WI	45.0014	-90.3312
Dormont	PA	40.394	-80.0377
Dorneyville	PA	40.5766	-75.5196
Dorothy	NJ	39.4043	-74.832
Dorothy	WV	37.9564	-81.4511
Dorr	MI	42.7267	-85.7169
Dorrance	KS	38.8469	-98.59
Dorrington	CA	38.3045	-120.2663
Dorris	CA	41.965	-121.9204
Dorset	VT	43.2605	-73.1084
Dorseyville	LA	30.1774	-91.1614
Dorseyville	PA	40.5798	-79.8897
Dortches	NC	36.0114	-77.8572
Dos Palos	CA	36.9854	-120.6338
Dos Palos Y	CA	37.0468	-120.6395
Dot Lake	AK	63.5872	-144.2924
Dothan	AL	31.2337	-85.4068
Dotsero	CO	39.6476	-107.0499
Dotyville	OK	36.8514	-94.9098
Double Horn	TX	30.4983	-98.2185
Double Oak	TX	33.0625	-97.1074
Double Spring	NV	38.7788	-119.6154
Double Springs	AL	34.1496	-87.3894
Douds	IA	40.8446	-92.0732
Dougherty	IA	42.922	-93.0361
Dougherty	OK	34.3998	-97.0515
Douglas	AL	34.1683	-86.3234
Douglas	AZ	31.3993	-109.5413
Douglas	CA	40.645	-122.9274
Douglas	GA	31.5061	-82.8543
Douglas	MI	42.6389	-86.2076
Douglas	ND	47.8577	-101.5019
Douglas	NE	40.5932	-96.3882
Douglas	OK	36.2605	-97.6666
Douglas	WY	42.7548	-105.3978
Douglas Flat	CA	38.1146	-120.4529
Douglass	KS	37.5169	-97.0105
Douglass Hills	KY	38.2361	-85.5532
Douglassville	PA	40.2599	-75.7242
Douglassville	TX	33.1916	-94.3519
Douglasville	GA	33.7368	-84.7011
Dousman	WI	43.0094	-88.4756
Dove Creek	CO	37.7668	-108.9072
Dove Valley	CO	39.5749	-104.8324
Dover	AR	35.391	-93.1142
Dover	DE	39.1606	-75.5217
Dover	FL	27.9868	-82.2311
Dover	ID	48.2592	-116.6098
Dover	IL	41.4342	-89.3958
Dover	KY	38.7567	-83.8883
Dover	MA	42.2467	-71.2681
Dover	MN	43.9698	-92.134
Dover	MO	39.1941	-93.6895
Dover	NC	35.2155	-77.4338
Dover	NH	43.1864	-70.8836
Dover	NJ	40.8856	-74.5592
Dover	OH	40.53	-81.481
Dover	OK	35.9813	-97.9108
Dover	PA	40.0033	-76.8484
Dover	TN	36.4816	-87.8438
Dover Base Housing	DE	39.1163	-75.483
Dover Beaches North	NJ	39.9935	-74.0707
Dover Beaches South	NJ	39.9549	-74.0817
Dover Hill	IN	38.7192	-86.8013
Dover Plains	NY	41.7393	-73.573
Dover-Foxcroft	ME	45.2051	-69.2232
Dovesville	SC	34.4038	-79.9085
Dovray	MN	44.0545	-95.5477
Dow	IA	41.9275	-95.4944
Dowagiac	MI	41.9834	-86.1128
Dowell	IL	37.9396	-89.2395
Dowelltown	TN	36.0125	-85.9426
Dowling	MI	42.5298	-85.2342
Downers Grove	IL	41.795	-88.0211
Downey	CA	33.9382	-118.1309
Downey	IA	41.6119	-91.3473
Downey	ID	42.4289	-112.1233
Downieville	CA	39.5786	-120.8164
Downieville-Lawson-Dumont	CO	39.7666	-105.6067
Downing	MO	40.4868	-92.3686
Downing	WI	45.0498	-92.1243
Downingtown	PA	40.0083	-75.7022
Downs	IL	40.3988	-88.8892
Downs	KS	39.5046	-98.5473
Downsville	LA	32.6264	-92.4129
Downsville	MD	39.5548	-77.8016
Downsville	NY	42.0846	-74.9977
Downsville	WI	44.7751	-91.9287
Dows	IA	42.6584	-93.502
Doyle	CA	40.0272	-120.1154
Doyle	TN	35.8553	-85.5121
Doylestown	OH	40.97	-81.6957
Doylestown	PA	40.3142	-75.1277
Doylestown	WI	43.4283	-89.1469
Doyline	LA	32.5207	-93.4157
Dozier	AL	31.5054	-86.3692
Doña Ana	NM	32.3939	-106.8177
Dragoon	AZ	32.0215	-110.0347
Drain	OR	43.6623	-123.3143
Drake	ND	47.9227	-100.3744
Drakes Branch	VA	36.9933	-78.6009
Drakesboro	KY	37.2173	-87.0499
Drakesville	IA	40.7986	-92.4813
Dranesville	VA	38.9967	-77.3703
Draper	SD	43.9262	-100.5372
Draper	UT	40.4971	-111.8646
Draper	VA	37.0002	-80.7325
Drasco	AR	35.6338	-91.9418
Dravosburg	PA	40.3506	-79.8902
Drayton	ND	48.5621	-97.1795
Drayton	SC	34.9762	-81.9026
Dresbach	MN	43.8869	-91.3468
Dresden	KS	39.6228	-100.419
Dresden	NY	42.6839	-76.957
Dresden	OH	40.1222	-82.0134
Dresden	TN	36.2799	-88.6991
Dresser	IN	39.4633	-87.4239
Dresser	WI	45.3632	-92.6347
Drew	MS	33.8101	-90.5304
Drexel	MO	38.5009	-94.6038
Drexel	NC	35.7568	-81.6088
Drexel	OH	39.7382	-84.293
Drexel Heights	AZ	32.1453	-111.0481
Drexel Hill	PA	39.9495	-75.3039
Drifting	PA	41.0217	-78.114
Driftwood	PA	41.344	-78.123
Driftwood	TX	30.1331	-98.0373
Driggs	ID	43.7302	-111.104
Dripping Springs	AZ	33.1049	-110.7549
Dripping Springs	OK	36.1709	-94.6852
Dripping Springs	TX	30.1959	-98.0937
Driscoll	ND	46.8427	-100.1439
Driscoll	TX	27.673	-97.751
Drowning Creek	OK	36.4778	-94.8942
Druid Hills	GA	33.7841	-84.3292
Druid Hills	KY	38.2649	-85.6618
Drum Point	MD	38.3304	-76.436
Drummond	ID	43.9996	-111.3434
Drummond	MT	46.6666	-113.147
Drummond	OK	36.3017	-98.0358
Drummond	WI	46.3437	-91.2499
Drumright	OK	35.9899	-96.5974
Dry Creek	AK	63.6266	-144.6392
Dry Creek	OK	35.7388	-94.8733
Dry Prong	LA	31.5813	-92.5314
Dry Ridge	KY	38.6854	-84.6002
Dry Ridge	OH	39.2539	-84.6434
Dry Run	OH	39.1046	-84.3311
Dry Tavern	PA	39.9399	-80.0095
Dry Valley	NV	37.8843	-114.305
Dryden	MI	42.9456	-83.124
Dryden	NY	42.4908	-76.3014
Dryden	VA	36.7758	-82.9441
Drysdale	AZ	32.6452	-114.7068
Drytown	CA	38.4415	-120.8605
Dryville	PA	40.4617	-75.7548
Du Bois	IL	38.2214	-89.2127
Du Bois	NE	40.0348	-96.0472
Du Pont	GA	30.9891	-82.8691
Du Quoin	IL	38.0017	-89.2328
DuBois	PA	41.1223	-78.7562
DuPont	WA	47.1074	-122.6476
Duane Lake	NY	42.7522	-74.1073
Duanesburg	NY	42.7634	-74.1331
Duarte	CA	34.161	-117.9504
Dubach	LA	32.7033	-92.6615
Dubberly	LA	32.5476	-93.2323
Dublin	CA	37.7161	-121.8962
Dublin	GA	32.5355	-82.9288
Dublin	IN	39.8125	-85.2052
Dublin	MS	34.0726	-90.4892
Dublin	NC	34.6562	-78.7231
Dublin	OH	40.1133	-83.1458
Dublin	PA	40.3769	-75.2059
Dublin	TX	32.0878	-98.3389
Dublin	VA	37.1055	-80.6897
Dubois	ID	44.1712	-112.2283
Dubois	IN	38.4463	-86.7975
Dubois	WY	43.546	-109.6476
Duboistown	PA	41.2232	-77.0379
Dubuque	IA	42.4989	-90.7073
Duchesne	UT	40.1753	-110.3941
Duchess Landing	OK	35.3985	-95.4166
Duck	NC	36.1857	-75.755
Duck Hill	MS	33.6316	-89.7154
Duck Key	FL	24.7728	-80.9095
Ducktown	TN	35.036	-84.3848
Ducor	CA	35.8927	-119.047
Dudley	GA	32.5335	-83.0836
Dudley	MO	36.7897	-90.0916
Dudley	NC	35.2652	-78.0405
Dudley	PA	40.2053	-78.1783
Dudley	SD	43.3082	-103.8192
Dudleyville	AZ	32.86	-110.7165
Due West	SC	34.3348	-82.3903
Duenweg	MO	37.0892	-94.4093
Duffield	VA	36.7196	-82.796
Dufur	OR	45.4531	-121.1287
Dugger	IN	39.0704	-87.259
Dugway	UT	40.2307	-112.7541
Dukedom	TN	36.494	-88.7219
Dulac	LA	29.4008	-90.6932
Dulce	NM	36.9538	-107.0003
Dulles Town Center	VA	39.0235	-77.4135
Duluth	GA	34.0015	-84.1505
Duluth	MN	46.7745	-92.1341
Duluth	WA	45.7838	-122.647
Dumas	AR	33.8834	-91.4856
Dumas	MS	34.638	-88.8431
Dumas	TX	35.862	-101.965
Dumb Hundred	PA	40.317	-78.4105
Dumbarton	VA	37.6119	-77.5083
Dumfries	VA	38.5673	-77.3224
Dumont	IA	42.7522	-92.9737
Dumont	MN	45.7174	-96.4231
Dumont	NJ	40.9452	-73.9924
Dunbar	NE	40.6687	-96.0309
Dunbar	PA	39.9783	-79.6147
Dunbar	SC	33.5352	-79.3523
Dunbar	VA	36.9733	-82.7459
Dunbar	WI	45.6467	-88.1797
Dunbar	WV	38.3695	-81.7361
Duncan	AZ	32.75	-109.0884
Duncan	IA	43.1082	-93.7021
Duncan	MS	34.0418	-90.7459
Duncan	NE	41.3904	-97.4927
Duncan	OK	34.4816	-97.9605
Duncan	SC	34.9292	-82.1476
Duncan Falls	OH	39.8825	-81.9137
Duncan Ranch Colony	MT	46.4418	-110.0263
Duncannon	PA	40.3952	-77.0277
Duncansville	PA	40.4263	-78.4303
Duncanville	TX	32.6459	-96.9139
Duncombe	IA	42.4698	-93.9968
Dundalk	MD	39.2668	-76.4965
Dundarrach	NC	34.9247	-79.1575
Dundas	IL	38.8346	-88.0855
Dundas	MN	44.4277	-93.2038
Dundee	FL	28.0173	-81.6034
Dundee	IA	42.5793	-91.5465
Dundee	MI	41.9665	-83.6694
Dundee	MN	43.844	-95.4666
Dundee	MS	34.5321	-90.4484
Dundee	NY	42.5236	-76.9774
Dundee	OH	40.5868	-81.6069
Dundee	OR	45.2758	-123.0074
Dune Acres	IN	41.6518	-87.0888
Dunean	SC	34.8193	-82.423
Dunedin	FL	28.0257	-82.8154
Duneland Beach	IN	41.7577	-86.8301
Dunellen	NJ	40.5903	-74.4657
Dunes	OR	43.9105	-124.0911
Dunfermline	IL	40.4917	-90.0325
Dungannon	VA	36.8284	-82.4681
Dunkerton	IA	42.5685	-92.16
Dunkirk	IN	40.3743	-85.2082
Dunkirk	MD	38.7182	-76.6768
Dunkirk	NY	42.4806	-79.3329
Dunkirk	OH	40.7881	-83.6426
Dunlap	IA	41.8519	-95.6019
Dunlap	IL	40.8452	-89.6759
Dunlap	IN	41.6347	-85.9226
Dunlap	KS	38.5763	-96.3676
Dunlap	OH	39.2962	-84.6385
Dunlap	TN	35.3675	-85.3898
Dunlevy	PA	40.1096	-79.8588
Dunlo	PA	40.2934	-78.7176
Dunmor	KY	37.0762	-86.986
Dunmore	PA	41.414	-75.6063
Dunn	NC	35.3116	-78.613
Dunn Center	ND	47.3531	-102.6228
Dunn Loring	VA	38.8941	-77.2292
Dunnavant	AL	33.4952	-86.5402
Dunnell	MN	43.5605	-94.7752
Dunnellon	FL	29.0596	-82.4254
Dunnigan	CA	38.8926	-121.9742
Dunning	NE	41.8271	-100.1045
Dunnstown	PA	41.1501	-77.4207
Dunreith	IN	39.8028	-85.4366
Dunseith	ND	48.813	-100.0622
Dunsmuir	CA	41.2315	-122.2709
Dunstan	ME	43.5691	-70.3862
Dunthorpe	OR	45.4409	-122.6591
Dunwoody	GA	33.9414	-84.3127
Dupo	IL	38.5161	-90.2176
Dupont	IN	38.8915	-85.5167
Dupont	OH	41.0554	-84.3008
Dupont	PA	41.3238	-75.7419
Dupont	WV	38.2666	-81.5688
Dupree	SD	45.0495	-101.6013
Dupuyer	MT	48.1824	-112.4745
Duque	PR	18.2374	-65.7424
Duquesne	MO	37.0709	-94.4568
Duquesne	PA	40.3735	-79.8502
Duran	NM	34.4636	-105.3807
Durand	IL	42.4338	-89.3268
Durand	MI	42.9128	-83.9891
Durand	WI	44.6224	-91.9603
Durango	CO	37.2654	-107.8782
Durango	IA	42.562	-90.7754
Durant	IA	41.6011	-90.9138
Durant	MS	33.0819	-89.8573
Durant	OK	33.9952	-96.3925
Durbin	WV	38.5471	-79.8278
Durham	CA	39.6294	-121.7908
Durham	CT	41.4689	-72.6845
Durham	KS	38.4845	-97.2269
Durham	NC	35.9781	-78.8995
Durham	NH	43.1428	-70.925
Durham	OK	35.8439	-99.9261
Durham	OR	45.3945	-122.758
Durhamville	NY	43.1226	-75.665
Duryea	PA	41.3513	-75.7761
Dushore	PA	41.526	-76.3985
Duson	LA	30.2384	-92.1891
Dustin	OK	35.2712	-96.0278
Dustin Acres	CA	35.2159	-119.375
Dutch Flat	CA	39.208	-120.8345
Dutch Island	GA	32.0036	-81.0328
Dutch John	UT	40.9271	-109.4031
Dutch Neck	NJ	39.4017	-75.2787
Dutchtown	MO	37.2598	-89.6465
Dutton	AL	34.6062	-85.9119
Dutton	MT	47.8475	-111.7143
Duvall	WA	47.7355	-121.9722
Duxbury	MA	42.0444	-70.6792
Dwale	KY	37.6267	-82.7313
Dwight	IL	41.0987	-88.4221
Dwight	KS	38.8452	-96.5922
Dwight	ND	46.304	-96.7401
Dwight	NE	41.0827	-97.0191
Dwight Mission	OK	35.558	-94.8505
Dyckesville	WI	44.6403	-87.7648
Dyer	AR	35.4944	-94.1388
Dyer	IN	41.4978	-87.509
Dyer	NV	37.6561	-118.028
Dyer	TN	36.0716	-88.9939
Dyersburg	TN	36.0468	-89.378
Dyersville	IA	42.4815	-91.1166
Dyess	AR	35.5893	-90.2133
Dysart	IA	42.1721	-92.3091
E. Lopez	TX	26.3087	-98.6379
Eads	CO	38.4816	-102.7798
Eagan	MN	44.8152	-93.1628
Eagar	AZ	34.1068	-109.3012
Eagarville	IL	39.1087	-89.779
Eagle	AK	64.7434	-141.1138
Eagle	CO	39.6432	-106.8213
Eagle	ID	43.6934	-116.346
Eagle	MI	42.8098	-84.7909
Eagle	NE	40.8159	-96.4326
Eagle	OK	35.9338	-98.59
Eagle	PA	40.0762	-75.6847
Eagle	WI	42.8822	-88.4634
Eagle Bay	NY	43.7686	-74.8174
Eagle Bend	MN	46.1643	-95.0341
Eagle Bend	MS	32.5275	-91.0247
Eagle Butte	SD	44.9944	-101.2318
Eagle Creek	PA	40.8988	-77.8935
Eagle Creek Colony	MT	48.7021	-111.2031
Eagle Crest	OR	44.2614	-121.2995
Eagle Grove	GA	34.2856	-83.0007
Eagle Grove	IA	42.6663	-93.9024
Eagle Harbor	MD	38.5665	-76.6871
Eagle Harbor	MI	47.4515	-88.1535
Eagle Lake	FL	27.9743	-81.7554
Eagle Lake	IL	41.3703	-87.5552
Eagle Lake	ME	47.0344	-68.589
Eagle Lake	MN	44.1635	-93.882
Eagle Lake	PA	41.2801	-75.4729
Eagle Lake	TX	29.5873	-96.3286
Eagle Lake	WI	42.6956	-88.1288
Eagle Mountain	UT	40.3143	-112.0117
Eagle Nest	NM	36.547	-105.2607
Eagle Pass	TX	28.7128	-100.4848
Eagle Point	AL	33.4009	-86.6768
Eagle Point	OR	42.4677	-122.8016
Eagle River	MI	47.4044	-88.2612
Eagle River	WI	45.9247	-89.2578
Eagle Rock	MO	36.5541	-93.7436
Eagle Rock	VA	37.6423	-79.7919
Eagles Mere	PA	41.4098	-76.5831
Eagleton	TN	35.7882	-83.9362
Eagletown	OK	34.0419	-94.5702
Eagleview	PA	40.0594	-75.6807
Eagleville	CA	41.319	-120.1146
Eagleville	MO	40.4687	-93.986
Eagleville	PA	40.1599	-75.409
Eagleville	TN	35.7421	-86.6528
Eakles Mill	MD	39.4671	-77.686
Eakly	OK	35.3054	-98.5562
Eareckson Station	AK	52.7211	174.1071
Earl	NC	35.1954	-81.534
Earl	OK	34.2034	-96.8921
Earl Park	IN	40.6856	-87.4201
Earle	AR	35.2734	-90.4643
Earlham	IA	41.4944	-94.1223
Earlimart	CA	35.8914	-119.2721
Earling	IA	41.7763	-95.419
Earling	WV	37.7668	-81.9161
Earlington	KY	37.2752	-87.5061
Earlsboro	OK	35.3292	-96.8029
Earlston	PA	40.0041	-78.3732
Earlton	KS	37.5874	-95.4698
Earlville	IA	42.4827	-91.2701
Earlville	IL	41.5881	-88.923
Earlville	NY	42.7401	-75.5436
Early	IA	42.4611	-95.1524
Early	TX	31.7422	-98.9366
Earlysville	VA	38.1546	-78.4689
Earth	TX	34.2338	-102.4092
Easley	SC	34.8198	-82.5822
East	CT	41.3604	-73.1865
East Alliance	OH	40.9086	-81.0718
East Alto Bonito	TX	26.3023	-98.6358
East Alton	IL	38.8841	-90.1079
East Altoona	PA	40.5469	-78.3636
East Amana	IA	41.8086	-91.8527
East Arcadia	NC	34.3816	-78.3232
East Atlantic Beach	NY	40.5856	-73.7122
East Aurora	NY	42.7668	-78.617
East Avon	NY	42.9128	-77.7073
East Bakersfield	CA	35.3832	-118.9744
East Bangor	PA	40.8803	-75.1864
East Bank	WV	38.2153	-81.4441
East Barre	VT	44.1483	-72.4495
East Basin	UT	40.7368	-111.4691
East Bend	NC	36.2175	-80.5089
East Berlin	PA	39.9368	-76.9795
East Bernard	TX	29.5244	-96.063
East Bernstadt	KY	37.1927	-84.1292
East Berwick	PA	41.0697	-76.2174
East Bethel	MN	45.3532	-93.2177
East Brady	PA	40.9819	-79.6103
East Brewton	AL	31.0914	-87.0553
East Bronson	FL	29.4593	-82.5905
East Brookfield	MA	42.2291	-72.0524
East Brooklyn	CT	41.7921	-71.9064
East Brooklyn	IL	41.1727	-88.2654
East Burke	VT	44.5877	-71.941
East Butler	PA	40.8788	-79.8473
East Camden	AR	33.6084	-92.745
East Camden	SC	34.2687	-80.5681
East Canton	OH	40.7889	-81.285
East Cape Girardeau	IL	37.294	-89.4802
East Carbon	UT	39.533	-110.4295
East Carondelet	IL	38.5371	-90.24
East Cathlamet	WA	46.1983	-123.36
East Charlotte	VT	44.3184	-73.1909
East Chicago	IN	41.6481	-87.4529
East Cleveland	OH	41.5307	-81.5785
East Cleveland	TN	35.1525	-84.8542
East Columbia	TX	29.141	-95.6051
East Conemaugh	PA	40.3476	-78.8861
East Dailey	WV	38.7794	-79.8911
East Dennis	MA	41.7354	-70.1574
East Dorset	VT	43.2437	-73.0075
East Douglas	MA	42.0811	-71.7195
East Dublin	GA	32.5469	-82.867
East Dubuque	IL	42.4883	-90.6242
East Duke	OK	34.6628	-99.5696
East Dundee	IL	42.0974	-88.2481
East Dunseith	ND	48.8632	-100.0219
East Durham	NY	42.3657	-74.0925
East Earl	PA	40.1102	-76.026
East Ellijay	GA	34.6652	-84.4908
East End	AR	34.5545	-92.3275
East End Colony	MT	48.7519	-109.5466
East Enterprise	IN	38.8708	-84.9881
East Fairview	ND	47.8534	-104.0359
East Falmouth	MA	41.5682	-70.5574
East Farmingdale	NY	40.7367	-73.4114
East Flat Rock	NC	35.281	-82.4166
East Foothills	CA	37.3826	-121.8137
East Fork	AZ	33.8107	-109.921
East Frankfort	NY	43.017	-75.0648
East Franklin	NJ	40.4933	-74.4711
East Freedom	PA	40.3552	-78.4305
East Freehold	NJ	40.2758	-74.2413
East Fultonham	OH	39.8487	-82.1193
East Gaffney	SC	35.0854	-81.6243
East Galesburg	IL	40.9428	-90.311
East Germantown	IN	39.8132	-85.137
East Gillespie	IL	39.1378	-89.8127
East Glacier Park	MT	48.4459	-113.2235
East Glenville	NY	42.864	-73.9289
East Globe	AZ	33.3511	-110.7062
East Grand Forks	MN	47.9286	-97.0138
East Grand Rapids	MI	42.9466	-85.6068
East Greenbush	NY	42.5952	-73.705
East Greenville	PA	40.4057	-75.506
East Griffin	GA	33.2434	-84.2326
East Gull Lake	MN	46.397	-94.3638
East Hampton	CT	41.5738	-72.4849
East Hampton	NY	40.9515	-72.1961
East Hampton North	NY	40.9728	-72.1891
East Hartford	CT	41.7607	-72.6076
East Harwich	MA	41.7086	-70.0318
East Haven	CT	41.2935	-72.859
East Hazel Crest	IL	41.5758	-87.6503
East Helena	MT	46.5845	-111.9208
East Hemet	CA	33.7301	-116.941
East Herkimer	NY	43.0315	-74.9642
East Highland Park	VA	37.5775	-77.3868
East Hills	NY	40.7958	-73.6292
East Hodge	LA	32.2776	-92.7137
East Honolulu	HI	21.2884	-157.7179
East Hope	ID	48.2409	-116.2894
East Islip	NY	40.7262	-73.1873
East Ithaca	NY	42.4245	-76.4587
East Jordan	MI	45.1522	-85.1304
East Kapolei	HI	21.3633	-158.0409
East Kingston	NY	41.9509	-73.9746
East Lake	FL	28.1229	-82.6891
East Lake-Orient Park	FL	28.0044	-82.3647
East Lansdowne	PA	39.944	-75.2608
East Lansing	MI	42.7489	-84.4824
East Laurinburg	NC	34.7691	-79.4451
East Lexington	VA	37.8015	-79.4165
East Liberty	OH	40.3339	-83.585
East Liverpool	OH	40.633	-80.5674
East Los Angeles	CA	34.0315	-118.1686
East Lynn	IL	40.4662	-87.8007
East Lynne	MO	38.6682	-94.2307
East Malta Colony	MT	48.3506	-107.6108
East Marianna	PA	40.0216	-80.0883
East Marion	NY	41.1353	-72.3352
East Massapequa	NY	40.6762	-73.4371
East McKeesport	PA	40.3848	-79.8074
East Meadow	NY	40.7201	-73.5589
East Merrimack	NH	42.872	-71.4811
East Middlebury	VT	43.9766	-73.1002
East Millinocket	ME	45.6271	-68.5738
East Millstone	NJ	40.4972	-74.5697
East Milton	FL	30.6172	-86.9643
East Missoula	MT	46.8797	-113.9472
East Moline	IL	41.5199	-90.3879
East Montpelier	VT	44.2673	-72.4912
East Moriches	NY	40.8088	-72.7566
East Mountain	TX	32.5858	-94.858
East Nassau	NY	42.539	-73.505
East New Market	MD	38.597	-75.9231
East Newark	NJ	40.752	-74.1622
East Newnan	GA	33.3458	-84.7767
East Nicolaus	CA	38.91	-121.5443
East Niles	CA	35.3683	-118.9225
East Northport	NY	40.8791	-73.3232
East Norwich	NY	40.8495	-73.5289
East Oakdale	CA	37.7839	-120.7986
East Oolitic	IN	38.8997	-86.5122
East Orange	NJ	40.7651	-74.2117
East Orosi	CA	36.5481	-119.2599
East Palatka	FL	29.6496	-81.599
East Palestine	OH	40.8391	-80.5466
East Palo Alto	CA	37.4678	-122.1325
East Pasadena	CA	34.1368	-118.0775
East Patchogue	NY	40.77	-72.9818
East Pecos	NM	35.5766	-105.65
East Peoria	IL	40.6734	-89.5418
East Pepperell	MA	42.6625	-71.5621
East Peru	IA	41.227	-93.9295
East Petersburg	PA	40.1034	-76.3497
East Pittsburgh	PA	40.3969	-79.8382
East Pleasant View	CO	39.7277	-105.1572
East Point	AL	34.1912	-86.7922
East Point	GA	33.6711	-84.4734
East Port Orchard	WA	47.5193	-122.6183
East Porterville	CA	36.0582	-118.9749
East Poultney	VT	43.5256	-73.215
East Prairie	MO	36.7789	-89.3841
East Prospect	PA	39.971	-76.5214
East Providence	RI	41.8004	-71.3593
East Quincy	CA	39.9164	-120.9189
East Quogue	NY	40.8459	-72.5754
East Rancho Dominguez	CA	33.8948	-118.1956
East Randolph	NY	42.1681	-78.9572
East Renton Highlands	WA	47.4738	-122.0885
East Richmond Heights	CA	37.9451	-122.3139
East Ridge	TN	34.9973	-85.2285
East Riverdale	MD	38.9598	-76.911
East Rochester	NY	43.1122	-77.4872
East Rochester	OH	40.7495	-81.0399
East Rochester	PA	40.6982	-80.269
East Rockaway	NY	40.6438	-73.6671
East Rockingham	NC	34.9119	-79.7648
East Rocky Hill	NJ	40.4152	-74.618
East Rutherford	NJ	40.8171	-74.085
East Salem	PA	40.6087	-77.2369
East San Gabriel	CA	34.1162	-118.0799
East Sandwich	MA	41.7343	-70.4307
East Setauket	NY	40.921	-73.0937
East Sharpsburg	PA	40.3345	-78.3722
East Shore	CA	40.2453	-121.0768
East Shoreham	NY	40.9502	-72.8754
East Side	PA	41.0624	-75.7622
East Smithfield	PA	41.8691	-76.6306
East Sonora	CA	37.9742	-120.338
East Sparta	OH	40.6635	-81.3643
East Spencer	NC	35.6799	-80.4236
East Springfield	OH	40.4474	-80.8599
East St. Louis	IL	38.6164	-90.1305
East Stone Gap	VA	36.8657	-82.7435
East Stroudsburg	PA	41.0049	-75.1715
East Sumter	SC	33.9269	-80.2929
East Syracuse	NY	43.0638	-76.0698
East Tawakoni	TX	32.9076	-95.9331
East Tawas	MI	44.2908	-83.4838
East Thermopolis	WY	43.6441	-108.1979
East Troy	WI	42.7852	-88.3956
East Tulare Villa	CA	36.2038	-119.2803
East Uniontown	PA	39.896	-79.6976
East Valley	NV	38.9421	-119.6932
East Vandergrift	PA	40.5974	-79.5629
East Verde Estates	AZ	34.2983	-111.3646
East View	WV	39.2692	-80.3051
East Vineland	NJ	39.4766	-74.9057
East Washington	PA	40.1744	-80.2324
East Waterford	PA	40.3711	-77.6047
East Wenatchee	WA	47.4175	-120.2838
East Whittier	CA	33.9244	-117.9887
East Williston	FL	29.3883	-82.4165
East Williston	NY	40.7608	-73.6336
East Worcester	NY	42.6284	-74.6743
East York	PA	39.9687	-76.6755
Eastabuchie	MS	31.4294	-89.2898
Eastborough	KS	37.6846	-97.2586
Eastchester	NY	40.9583	-73.8075
Eastern Goleta Valley	CA	34.4439	-119.7855
Easthampton	MA	42.2654	-72.6708
Eastlake	MI	44.2455	-86.2929
Eastlake	OH	41.6566	-81.4291
Eastland	TX	32.4022	-98.8177
Eastlawn Gardens	PA	40.748	-75.2847
Eastman	GA	32.1976	-83.1707
Eastman	WI	43.1652	-91.0328
Eastmont	WA	47.8974	-122.1815
Easton	CA	36.6524	-119.7908
Easton	IL	40.2321	-89.8416
Easton	KS	39.3455	-95.1171
Easton	MD	38.7763	-76.0705
Easton	MN	43.7661	-93.9
Easton	MO	39.7229	-94.6406
Easton	PA	40.686	-75.2185
Easton	TX	32.3819	-94.5912
Easton	WA	47.2327	-121.1595
Easton	WI	43.836	-89.7991
Eastover	NC	35.0953	-78.7862
Eastover	SC	33.8779	-80.6949
Eastpoint	FL	29.7567	-84.8617
Eastpointe	MI	42.4661	-82.9463
Eastport	ME	44.9109	-67.0092
Eastport	MI	45.1118	-85.3511
Eastport	NY	40.8351	-72.7351
Eastshore	KS	38.3845	-97.0664
Eastvale	CA	33.9633	-117.5824
Eastvale	PA	40.7666	-80.3148
Eastview	TN	35.0877	-88.5517
Eastville	VA	37.3511	-75.9408
Eastwood	LA	32.5607	-93.5625
Eastwood	MI	42.3023	-85.5446
Eaton	CO	40.5257	-104.713
Eaton	IN	40.3269	-85.357
Eaton	OH	39.7501	-84.6345
Eaton Estates	OH	41.3049	-82.0137
Eaton Rapids	MI	42.5097	-84.6519
Eatons Neck	NY	40.931	-73.4018
Eatonton	GA	33.3258	-83.3889
Eatontown	NJ	40.2916	-74.0541
Eatonville	FL	28.615	-81.3924
Eatonville	WA	46.8682	-122.2696
Eau Claire	MI	41.9839	-86.3075
Eau Claire	PA	41.1368	-79.7985
Eau Claire	WI	44.8183	-91.4948
Ebensburg	PA	40.4881	-78.7265
Ebony	VA	36.5759	-77.984
Ebro	FL	30.4373	-85.882
Ebro	MN	47.4942	-95.5411
Eccles	WV	37.782	-81.2641
Echelon	NJ	39.8472	-74.9937
Echo	LA	31.1085	-92.2406
Echo	MN	44.6176	-95.4138
Echo	OR	45.7431	-119.1918
Echo	UT	40.9803	-111.4392
Echo Hills	CO	39.6747	-105.4134
Echols County	GA	30.714	-82.8974
Eckerty	IN	38.322	-86.6124
Eckhart Mines	MD	39.6552	-78.8941
Eckley	CO	40.1124	-102.4883
Eclectic	AL	32.6402	-86.0411
Economy	IN	39.9773	-85.0868
Economy	PA	40.6437	-80.1863
Ecorse	MI	42.2496	-83.1404
Ecru	MS	34.348	-89.0256
Ector	TX	33.5793	-96.2731
Edcouch	TX	26.2937	-97.9631
Eddington	PA	40.0865	-74.9445
Eddystone	PA	39.8548	-75.3371
Eddyville	IA	41.1593	-92.6303
Eddyville	IL	37.5002	-88.5851
Eddyville	KY	37.0774	-88.0749
Eddyville	NE	41.0122	-99.624
Eden	ID	42.6053	-114.2091
Eden	IN	39.9025	-85.769
Eden	MD	38.2782	-75.6548
Eden	MS	32.9837	-90.324
Eden	NC	36.503	-79.74
Eden	NY	42.6523	-78.9013
Eden	SD	45.6168	-97.4197
Eden	TX	31.2162	-99.844
Eden	UT	41.3062	-111.8038
Eden	WI	43.6941	-88.3661
Eden	WY	42.0602	-109.4392
Eden Isle	LA	30.2252	-89.8092
Eden Prairie	MN	44.8496	-93.4587
Eden Roc	HI	19.4917	-155.0958
Eden Valley	MN	45.3256	-94.5459
Edenborn	PA	39.8821	-79.8877
Edenburg	PA	40.5655	-75.9596
Edenton	NC	36.0586	-76.599
Edesville	MD	39.1539	-76.2072
Edgar	MT	45.4593	-108.8588
Edgar	NE	40.3683	-97.971
Edgar	WI	44.9229	-89.9626
Edgar Springs	MO	37.7026	-91.8661
Edgard	LA	30.0308	-90.5441
Edgartown	MA	41.3899	-70.5197
Edge Hill	GA	33.1534	-82.625
Edgecliff	TX	32.6561	-97.3406
Edgefield	LA	32.0501	-93.336
Edgefield	SC	33.7853	-81.9286
Edgeley	ND	46.3624	-98.7126
Edgemere	MD	39.2207	-76.4564
Edgemont	AR	35.6007	-92.1964
Edgemont	MD	39.6766	-77.5469
Edgemont	SD	43.2974	-103.8323
Edgemont Park	MI	42.7467	-84.5926
Edgemoor	DE	39.7539	-75.5055
Edgerton	KS	38.7908	-94.9436
Edgerton	MN	43.8753	-96.1305
Edgerton	MO	39.5023	-94.6296
Edgerton	OH	41.4496	-84.7498
Edgerton	WI	42.8389	-89.0696
Edgerton	WY	43.4134	-106.2474
Edgewater	AL	33.5301	-86.9528
Edgewater	CO	39.7508	-105.0626
Edgewater	FL	28.9544	-80.9409
Edgewater	MD	38.9397	-76.5514
Edgewater	NJ	40.8246	-73.9738
Edgewater Estates	TX	28.0969	-97.865
Edgewater Park	OK	34.8247	-98.3752
Edgewood	CA	41.4608	-122.4257
Edgewood	FL	28.4815	-81.3701
Edgewood	IA	42.6442	-91.4022
Edgewood	IL	38.9219	-88.6641
Edgewood	IN	40.1032	-85.7375
Edgewood	KY	39.0087	-84.5599
Edgewood	MD	39.4203	-76.2968
Edgewood	NM	35.1313	-106.2202
Edgewood	OH	41.8769	-80.7455
Edgewood	PA	40.4313	-79.884
Edgewood	TX	32.6908	-95.8822
Edgewood	WA	47.2321	-122.2857
Edgeworth	PA	40.5544	-80.1923
Edgington	IL	41.3869	-90.7637
Edie	PA	40.0863	-79.1279
Edina	MN	44.8911	-93.3598
Edina	MO	40.168	-92.173
Edinboro	PA	41.875	-80.1242
Edinburg	IL	39.6579	-89.3901
Edinburg	MO	40.0811	-93.6898
Edinburg	ND	48.4955	-97.863
Edinburg	PA	41.009	-80.4303
Edinburg	TX	26.3211	-98.1628
Edinburg	VA	38.8229	-78.5627
Edinburgh	IN	39.3509	-85.9625
Edison	CA	35.3473	-118.8698
Edison	GA	31.5608	-84.7374
Edison	NE	40.2792	-99.7758
Edison	OH	40.5583	-82.8632
Edison	WA	48.5676	-122.4343
Edisto	SC	33.4779	-80.8993
Edisto Beach	SC	32.4987	-80.3135
Edith Enclave	NM	35.2112	-106.5859
Edmeston	NY	42.6989	-75.2523
Edmond	KS	39.6271	-99.8199
Edmond	OK	35.6738	-97.4131
Edmonds	WA	47.8136	-122.3533
Edmondson	AR	35.105	-90.3055
Edmonson	TX	34.2791	-101.8967
Edmonston	MD	38.95	-76.9322
Edmonton	KY	36.9852	-85.6223
Edmore	MI	43.4076	-85.0367
Edmore	ND	48.4124	-98.4536
Edmund	SC	33.8637	-81.1918
Edmund	WI	42.9662	-90.2644
Edmundson	MO	38.7351	-90.3657
Edmundson Acres	CA	35.2273	-118.8233
Edna	CA	35.2108	-120.606
Edna	KS	37.0585	-95.3592
Edna	TX	28.9751	-96.6485
Edna Bay	AK	55.9676	-133.6923
Edneyville	NC	35.4026	-82.3343
Edom	TX	32.3741	-95.6093
Edon	OH	41.5562	-84.7694
Edroy	TX	27.9609	-97.6754
Edson	KS	39.335	-101.5495
Edwards	CO	39.6118	-106.6197
Edwards	MS	32.3326	-90.6056
Edwards	NY	44.3203	-75.2494
Edwards AFB	CA	34.9024	-117.9219
Edwardsburg	MI	41.7954	-86.0835
Edwardsport	IN	38.8126	-87.2513
Edwardsville	AL	33.8837	-85.4141
Edwardsville	IL	38.7908	-89.9886
Edwardsville	KS	39.0782	-94.8188
Edwardsville	PA	41.2602	-75.9099
Eek	AK	60.2163	-162.042
Effie	MN	47.8412	-93.6377
Effingham	IL	39.1198	-88.5509
Effingham	KS	39.5229	-95.3969
Effort	PA	40.9415	-75.4377
Efland	NC	36.0804	-79.1713
Egan	LA	30.2455	-92.5116
Egan	SD	44.0003	-96.6485
Egegik	AK	58.2051	-157.522
Egeland	ND	48.6281	-99.098
Egg Harbor	NJ	39.5637	-74.5959
Egg Harbor	WI	45.0513	-87.3049
Eggertsville	NY	42.9665	-78.8072
Eggleston	VA	37.2872	-80.6219
Eglin AFB	FL	30.4605	-86.5505
Egypt	AL	34.0759	-86.1651
Egypt	AR	35.8678	-90.9458
Egypt	PA	40.6853	-75.533
Egypt Lake-Leto	FL	28.0173	-82.5061
Ehrenberg	AZ	33.6142	-114.483
Ehrenfeld	PA	40.3752	-78.7773
Ehrhardt	SC	33.0985	-81.0138
Eidson Road	TX	28.6717	-100.4827
Eielson AFB	AK	64.6733	-147.0595
Eighty Four	PA	40.1777	-80.1303
Eitzen	MN	43.5084	-91.465
Ekalaka	MT	45.8892	-104.5517
Ekron	KY	37.9303	-86.1764
Ekwok	AK	59.3458	-157.487
El Adobe	CA	35.2451	-118.9588
El Brazil	TX	26.4687	-98.7268
El Cajon	CA	32.8017	-116.9605
El Camino Angosto	TX	26.1115	-97.6438
El Campo	TX	29.2007	-96.2723
El Capitan	AZ	33.2383	-110.7833
El Castillo	TX	26.3349	-98.6387
El Cenizo	TX	27.3317	-99.5013
El Centro	CA	32.7864	-115.5602
El Centro Naval Air Facility	CA	32.8252	-115.6681
El Cerrito	CA	37.9196	-122.3025
El Cerro	NM	34.7805	-106.6957
El Cerro Mission	NM	34.7687	-106.6447
El Chaparral	TX	26.3488	-98.7673
El Combate	PR	17.9831	-67.2089
El Dara	IL	39.6228	-90.9917
El Dorado	AR	33.219	-92.6641
El Dorado	KS	37.8216	-96.8622
El Dorado Hills	CA	38.6761	-121.0477
El Dorado Springs	MO	37.8697	-94.02
El Duende	NM	36.0684	-106.1301
El Granada	CA	37.5142	-122.4648
El Indio	TX	28.5089	-100.3072
El Jebel	CO	39.407	-107.0942
El Lago	TX	29.5715	-95.0452
El Macero	CA	38.544	-121.6852
El Mangó	PR	18.2345	-65.8751
El Mesquite	TX	26.3847	-98.7716
El Mirage	AZ	33.5902	-112.3271
El Monte	CA	34.0746	-118.0291
El Monte Mobile	CA	36.5471	-119.425
El Moro	CO	37.2466	-104.4531
El Morro Valley	NM	35.0361	-108.3226
El Negro	PR	18.0369	-65.8494
El Nido	CA	37.1324	-120.4986
El Ojo	PR	18.0038	-66.3918
El Paraiso	PR	18.0648	-66.6021
El Paso	AR	35.1153	-92.0812
El Paso	IL	40.7405	-89.0182
El Paso	TX	31.8478	-106.4311
El Paso de Robles (Paso Robles)	CA	35.6285	-120.6504
El Portal	CA	37.6732	-119.7877
El Portal	FL	25.8553	-80.1962
El Prado Estates	AZ	32.7062	-114.5215
El Quiote	TX	26.3845	-98.9084
El Rancho	CA	36.2207	-119.0684
El Rancho	NM	35.8928	-106.0856
El Rancho	WY	42.268	-105.0477
El Rancho Vela	TX	26.4038	-98.769
El Refugio	TX	26.3406	-98.7589
El Reno	OK	35.5418	-97.9613
El Rio	CA	34.2454	-119.1568
El Rito	NM	36.3326	-106.1741
El Segundo	CA	33.9104	-118.4251
El Sobrante	CA	33.8725	-117.4625
El Socio	TX	26.3405	-98.6371
El Tumbao	PR	18.0009	-66.9021
El Valle de Arroyo Seco	NM	35.9526	-106.026
El Veintiséis	PR	18.4393	-66.2034
El Verano	CA	38.2975	-122.4915
Elaine	AR	34.3086	-90.8533
Eland	WI	44.8669	-89.209
Elba	AL	31.4172	-86.0771
Elba	MN	44.0867	-92.0169
Elba	NE	41.2853	-98.5693
Elba	NY	43.0768	-78.1889
Elbe	WA	46.7656	-122.196
Elberfeld	IN	38.1617	-87.4482
Elberon	IA	42.0055	-92.3161
Elbert	CO	39.2189	-104.5404
Elbert	TX	33.2748	-99.0021
Elberta	AL	30.3738	-87.5957
Elberta	MI	44.6207	-86.2342
Elberta	PA	40.5125	-78.3242
Elberta	UT	39.9558	-111.9569
Elberton	GA	34.1068	-82.8727
Elbing	KS	38.0534	-97.1283
Elbow Lake	MN	45.9896	-95.9788
Elbridge	NY	43.0379	-76.4424
Elburn	IL	41.886	-88.4609
Elcho	WI	45.4368	-89.1888
Elco	PA	40.0818	-79.8817
Elderon	WI	44.7874	-89.2521
Eldersburg	MD	39.4042	-76.9526
Elderton	PA	40.6945	-79.3421
Eldon	IA	40.918	-92.2182
Eldon	MO	38.3512	-92.5767
Eldon	OK	35.9401	-94.8092
Eldora	CO	39.9583	-105.585
Eldora	IA	42.3605	-93.1013
Eldorado	IL	37.8117	-88.4416
Eldorado	MD	38.583	-75.7903
Eldorado	OH	39.9043	-84.6753
Eldorado	OK	34.4729	-99.6496
Eldorado	PA	40.4812	-78.4393
Eldorado	TX	30.8617	-100.5979
Eldorado Springs	CO	39.9393	-105.2491
Eldorado at Santa Fe	NM	35.5272	-105.934
Eldred	IL	39.2862	-90.554
Eldred	NY	41.5268	-74.8788
Eldred	PA	41.9568	-78.3806
Eldridge	AL	33.9231	-87.6229
Eldridge	CA	38.3339	-122.5065
Eldridge	IA	41.639	-90.5809
Eleanor	WV	38.5361	-81.9249
Electra	TX	34.0323	-98.9202
Electric	WA	47.913	-119.0461
Eleele	HI	21.906	-159.5828
Elephant Butte	NM	33.1824	-107.2216
Elephant Head	AZ	31.7668	-110.9913
Eleva	WI	44.5766	-91.4703
Elfers	FL	28.2139	-82.7221
Elfin Cove	AK	58.0877	-136.2883
Elfin Forest	CA	33.0812	-117.1774
Elfrida	AZ	31.6792	-109.6869
Elgin	AZ	31.6666	-110.5327
Elgin	IA	42.9554	-91.6354
Elgin	IL	42.039	-88.3257
Elgin	KS	37.0016	-96.2806
Elgin	MN	44.1292	-92.2544
Elgin	ND	46.4015	-101.8474
Elgin	NE	41.9831	-98.0828
Elgin	OH	40.7427	-84.4762
Elgin	OK	34.7859	-98.2966
Elgin	OR	45.5647	-117.9213
Elgin	PA	41.907	-79.7465
Elgin	SC	34.6658	-80.7209
Elgin	TN	36.3284	-84.6091
Elgin	TX	30.3539	-97.3901
Elias-Fela Solis	TX	26.3854	-98.622
Elida	NM	33.9469	-103.6531
Elida	OH	40.787	-84.1997
Elim	AK	64.6182	-162.2766
Elim	PA	40.2972	-78.9455
Eliza	IL	41.2948	-90.9725
Elizabeth	CO	39.3653	-104.6039
Elizabeth	IL	42.3163	-90.2221
Elizabeth	IN	38.1241	-85.9739
Elizabeth	LA	30.8657	-92.8018
Elizabeth	MN	46.3801	-96.131
Elizabeth	MS	33.4271	-90.8807
Elizabeth	NC	36.2942	-76.2378
Elizabeth	NJ	40.6664	-74.1935
Elizabeth	PA	40.2716	-79.8872
Elizabeth	WV	39.0623	-81.3973
Elizabeth Lake	CA	34.6565	-118.3798
Elizabethton	TN	36.3396	-82.2378
Elizabethtown	IL	37.4499	-88.3035
Elizabethtown	IN	39.1351	-85.8124
Elizabethtown	KY	37.704	-85.8789
Elizabethtown	NC	34.622	-78.6068
Elizabethtown	NY	44.2261	-73.5889
Elizabethtown	OH	39.1627	-84.8041
Elizabethtown	PA	40.1533	-76.5987
Elizabethville	PA	40.5472	-76.816
Elizaville	IN	40.124	-86.3773
Elizaville	KY	38.415	-83.8202
Elk	ID	45.8209	-115.4411
Elk	KS	37.2891	-95.9103
Elk	OK	35.3896	-99.4287
Elk Creek	CA	39.5987	-122.5323
Elk Creek	KY	38.1152	-85.3716
Elk Creek	NE	40.2883	-96.1269
Elk Falls	KS	37.373	-96.1929
Elk Garden	WV	39.3862	-79.1556
Elk Grove	CA	38.4146	-121.385
Elk Grove	IL	42.005	-87.992
Elk Grove	PA	41.3066	-76.4088
Elk Horn	IA	41.5931	-95.0613
Elk Mound	WI	44.8744	-91.6862
Elk Mountain	WY	41.6883	-106.4135
Elk Park	NC	36.1582	-81.9808
Elk Plain	WA	47.0419	-122.3657
Elk Point	SD	42.6812	-96.6805
Elk Rapids	MI	44.898	-85.4045
Elk Ridge	UT	40.0104	-111.678
Elk River	ID	46.783	-116.1811
Elk River	MN	45.3322	-93.5665
Elk Run Heights	IA	42.4688	-92.256
Elkader	IA	42.8574	-91.4028
Elkhart	IA	41.7942	-93.5232
Elkhart	IL	40.0123	-89.4761
Elkhart	IN	41.6915	-85.9622
Elkhart	KS	37.0038	-101.8944
Elkhart	TX	31.6314	-95.5804
Elkhart Lake	WI	43.8314	-88.0138
Elkhorn	CA	36.8107	-121.7187
Elkhorn	KY	37.3203	-82.3523
Elkhorn	MT	46.2843	-111.9488
Elkhorn	WI	42.6716	-88.5363
Elkin	NC	36.2634	-80.8471
Elkins	AR	36.0172	-94.0235
Elkins	WV	38.9238	-79.854
Elkins Park	PA	40.0775	-75.128
Elkland	PA	41.9891	-77.3141
Elkmont	AL	34.9326	-86.977
Elko	NV	40.8381	-115.7678
Elko	SC	33.3807	-81.3805
Elko New Market	MN	44.5671	-93.3343
Elkport	IA	42.7418	-91.2748
Elkridge	MD	39.1955	-76.7411
Elkton	KY	36.8161	-87.1611
Elkton	MD	39.6058	-75.8217
Elkton	MI	43.8183	-83.181
Elkton	MN	43.6602	-92.7064
Elkton	OR	43.6374	-123.5691
Elkton	SD	44.2351	-96.4794
Elkton	TN	35.0628	-86.8958
Elkton	VA	38.4107	-78.6161
Elkview	WV	38.432	-81.4742
Elkville	IL	37.9094	-89.2372
Ellaville	GA	32.2377	-84.3091
Ellenboro	NC	35.3309	-81.7613
Ellenboro	WV	39.27	-81.0557
Ellendale	DE	38.8101	-75.4249
Ellendale	MN	43.8727	-93.2993
Ellendale	ND	46.0044	-98.5254
Ellensburg	WA	47.0012	-120.5496
Ellenton	FL	27.5266	-82.5267
Ellenton	GA	31.1767	-83.5871
Ellenville	NY	41.7047	-74.3622
Ellerbe	NC	35.0695	-79.757
Ellerslie	GA	32.6329	-84.7884
Ellerslie	MD	39.7137	-78.7762
Ellettsville	IN	39.2322	-86.6241
Ellicott	CO	38.8256	-104.3829
Ellicott	MD	39.2767	-76.834
Ellicottville	NY	42.2749	-78.6723
Ellijay	GA	34.6913	-84.4839
Ellinger	TX	29.8375	-96.705
Ellington	MO	37.2369	-90.9737
Ellinwood	KS	38.3573	-98.5838
Elliott	IA	41.1494	-95.163
Elliott	IL	40.4662	-88.2769
Elliott	MD	38.3081	-76.0107
Elliott	MS	33.6913	-89.7525
Elliott	ND	46.4023	-97.8149
Elliott	SC	34.1109	-80.171
Ellis	KS	38.9347	-99.5568
Ellis Grove	IL	38.0102	-89.9126
Ellisburg	NJ	39.9199	-75.0093
Ellisburg	NY	43.7351	-76.1344
Ellison Bay	WI	45.2553	-87.0729
Elliston	MT	46.5587	-112.4638
Elliston	VA	37.223	-80.2157
Ellisville	IL	40.6273	-90.306
Ellisville	MO	38.5896	-90.5884
Ellisville	MS	31.5973	-89.2103
Elloree	SC	33.53	-80.5708
Ellport	PA	40.8616	-80.2621
Ellsinore	MO	36.9328	-90.7477
Ellston	IA	40.8401	-94.1084
Ellsworth	IA	42.3102	-93.5819
Ellsworth	IL	40.4495	-88.7161
Ellsworth	KS	38.7326	-98.2286
Ellsworth	ME	44.5829	-68.4801
Ellsworth	MI	45.1672	-85.2429
Ellsworth	MN	43.5206	-96.0186
Ellsworth	PA	40.1053	-80.0226
Ellsworth	WI	44.7362	-92.4802
Ellwood	PA	40.862	-80.2829
Elm	NC	35.804	-77.8567
Elm Creek	NE	40.7201	-99.3756
Elm Creek	TX	28.7774	-100.4934
Elm Grove	OK	35.796	-94.5681
Elm Grove	WI	43.0475	-88.087
Elm Hall	MI	43.3573	-84.8307
Elm Springs	AR	36.2062	-94.2379
Elma	IA	43.2457	-92.4387
Elma	WA	47.0052	-123.4108
Elma Center	NY	42.8282	-78.6343
Elmdale	KS	38.373	-96.646
Elmdale	MN	45.834	-94.4942
Elmendorf	TX	29.2533	-98.323
Elmer	MO	39.9579	-92.6488
Elmer	NJ	39.5923	-75.1746
Elmer	OK	34.4808	-99.3521
Elmer	WA	48.0015	-118.9537
Elmhurst	IL	41.897	-87.9437
Elmira	CA	38.3523	-121.9077
Elmira	MO	39.5086	-94.1546
Elmira	NY	42.0934	-76.8096
Elmira	OR	44.0715	-123.3571
Elmira Heights	NY	42.1267	-76.8256
Elmo	MO	40.5187	-95.117
Elmo	MT	47.829	-114.3483
Elmo	TX	32.7397	-96.1527
Elmo	UT	39.3877	-110.8156
Elmont	NY	40.6992	-73.7062
Elmora	PA	40.6034	-78.7496
Elmore	AL	32.5566	-86.341
Elmore	MN	43.5064	-94.0883
Elmore	OH	41.4701	-83.2926
Elmore	OK	34.6293	-97.394
Elmsford	NY	41.0541	-73.8143
Elmwood	IL	40.7804	-89.9661
Elmwood	LA	29.954	-90.1874
Elmwood	NE	40.8428	-96.2952
Elmwood	WI	44.7801	-92.149
Elmwood Park	IL	41.9225	-87.8163
Elmwood Park	NJ	40.9045	-74.1195
Elmwood Park	WI	42.6913	-87.8221
Elmwood Place	OH	39.1855	-84.4892
Elnora	IN	38.8762	-87.0846
Elohim	OK	35.6415	-94.5105
Elon	NC	36.1023	-79.5088
Eloy	AZ	32.7413	-111.594
Elrama	PA	40.2517	-79.9243
Elrod	IN	39.0559	-85.1631
Elrod	NC	34.6072	-79.2308
Elrosa	MN	45.5629	-94.9472
Elroy	NC	35.3308	-77.9226
Elroy	WI	43.7416	-90.2702
Elsa	TX	26.2978	-97.9936
Elsah	IL	38.9541	-90.3553
Elsberry	MO	39.1676	-90.7882
Elsie	MI	43.0893	-84.3885
Elsie	NE	40.8472	-101.3892
Elsinore	UT	38.6838	-112.1401
Elsmere	DE	39.7384	-75.5946
Elsmere	KY	38.9937	-84.6019
Elsmore	KS	37.7942	-95.1499
Elton	LA	30.4813	-92.6976
Elvaston	IL	40.3956	-91.2488
Elverson	PA	40.1537	-75.8308
Elverta	CA	38.7185	-121.4455
Elwin	IL	39.7762	-88.9776
Elwood	IL	41.4181	-88.1172
Elwood	IN	40.2738	-85.8373
Elwood	KS	39.7515	-94.8934
Elwood	NE	40.5901	-99.862
Elwood	NJ	39.5694	-74.7079
Elwood	NY	40.8462	-73.3389
Elwood	UT	41.6732	-112.1366
Ely	IA	41.8803	-91.5863
Ely	MN	47.9056	-91.8507
Ely	NV	39.2649	-114.8709
Elyria	KS	38.2896	-97.6339
Elyria	NE	41.6801	-99.0053
Elyria	OH	41.3728	-82.108
Elysburg	PA	40.868	-76.5492
Elysian	MN	44.2064	-93.6813
Emajagua	PR	18.0015	-65.883
Embarrass	WI	44.6705	-88.7032
Embden	ND	46.805	-97.4395
Embreeville	TN	36.1759	-82.4489
Emden	IL	40.2982	-89.4851
Emeigh	PA	40.6969	-78.7848
Emelle	AL	32.7287	-88.3165
Emerado	ND	47.9286	-97.3616
Emerald	NE	40.8131	-96.8354
Emerald	WI	45.0867	-92.2495
Emerald Bay	TX	32.1613	-95.4386
Emerald Beach	MO	36.5742	-93.6708
Emerald Isle	NC	34.6644	-77.0314
Emerald Lake Hills	CA	37.4657	-122.2654
Emerald Lakes	PA	41.0841	-75.4137
Emerald Mountain	AL	32.4477	-86.0944
Emerson	AR	33.0973	-93.196
Emerson	GA	34.1313	-84.7454
Emerson	IA	41.018	-95.4027
Emerson	NE	42.2782	-96.7263
Emerson	NJ	40.975	-74.0232
Emery	SD	43.602	-97.6195
Emery	UT	38.9252	-111.2522
Emeryville	CA	37.8385	-122.3017
Emet	OK	34.206	-96.5393
Emhouse	TX	32.1613	-96.577
Emigrant	MT	45.3842	-110.7569
Emigration Canyon metro	UT	40.7886	-111.7414
Emigsville	PA	40.008	-76.7303
Emily	MN	46.769	-93.9805
Eminence	IN	39.5215	-86.6424
Eminence	KY	38.3637	-85.1769
Eminence	MO	37.1509	-91.3587
Emington	IL	40.9694	-88.3578
Emison	IN	38.7978	-87.4614
Emlenton	PA	41.1802	-79.7086
Emlyn	KY	36.6993	-84.1419
Emma	MO	38.9752	-93.495
Emma	NC	35.602	-82.5958
Emmaus	PA	40.5352	-75.4979
Emmet	AR	33.7225	-93.4662
Emmet	NE	42.4757	-98.8093
Emmetsburg	IA	43.1148	-94.6796
Emmett	ID	43.8692	-116.4913
Emmett	KS	39.3073	-96.0576
Emmett	MI	42.9934	-82.7653
Emmitsburg	MD	39.7052	-77.3213
Emmonak	AK	62.7756	-164.5093
Emmons	MN	43.5082	-93.4842
Emory	TX	32.877	-95.7663
Emory	VA	36.7798	-81.8274
Empire	CA	37.6431	-120.907
Empire	CO	39.7594	-105.6817
Empire	GA	32.3371	-83.283
Empire	LA	29.4452	-89.6144
Empire	MI	44.8126	-86.0593
Empire	NV	40.5759	-119.3431
Empire	OH	40.5117	-80.6261
Empire	OK	34.4776	-98.0594
Emporia	KS	38.4029	-96.1929
Emporia	VA	36.6962	-77.536
Emporium	PA	41.5104	-78.234
Emsworth	PA	40.5109	-80.0962
Encampment	WY	41.2088	-106.7948
Encantada-Ranchito-El Calaboz	TX	26.0347	-97.6364
Encantado	NM	35.7934	-105.9111
Enchanted Hills	IN	41.407	-85.6702
Enchanted Oaks	TX	32.2666	-96.109
Encinal	NM	35.1112	-107.4651
Encinal	TX	28.0405	-99.3545
Encinitas	CA	33.0506	-117.2636
Encino	NM	34.6518	-105.4586
Encino	TX	26.9363	-98.1153
Encore at Monroe	NJ	40.3196	-74.4671
Endeavor	WI	43.7144	-89.4692
Enderlin	ND	46.6215	-97.5956
Enders	NE	40.4549	-101.5356
Endicott	NE	40.0822	-97.0954
Endicott	NY	42.0975	-76.0634
Endicott	WA	46.9282	-117.6867
Endwell	NY	42.1229	-76.0236
Enemy Swim	SD	45.4294	-97.2869
Energy	IL	37.7707	-89.0239
Enetai	WA	47.5859	-122.6025
Enfield	IL	38.1009	-88.3381
Enfield	NC	36.1799	-77.669
Enfield	NH	43.6438	-72.1469
Engelhard	NC	35.5092	-76.0095
England	AR	34.5454	-91.9674
Englevale	ND	46.3912	-97.9038
Englewood	CO	39.647	-104.9945
Englewood	FL	26.9687	-82.3479
Englewood	KS	37.0404	-99.9876
Englewood	NJ	40.8912	-73.9725
Englewood	OH	39.8651	-84.3095
Englewood	PA	40.7815	-76.2449
Englewood	TN	35.4229	-84.4883
Englewood Cliffs	NJ	40.8846	-73.9447
English	IN	38.3408	-86.4592
English Creek	NJ	39.3785	-74.6503
Englishtown	NJ	40.2961	-74.3596
Enhaut	PA	40.2324	-76.8254
Enid	OK	36.4067	-97.8699
Enigma	GA	31.4013	-83.3199
Enlow	PA	40.4523	-80.2317
Ennis	MT	45.3461	-111.7313
Ennis	TX	32.3251	-96.6338
Enoch	UT	37.7666	-113.0453
Enochville	NC	35.5202	-80.6658
Enola	AR	35.1959	-92.2066
Enola	PA	40.2906	-76.9355
Enon	OH	39.865	-83.933
Enon	VA	37.3273	-77.3217
Enon Valley	PA	40.8558	-80.4562
Enoree	SC	34.6605	-81.9625
Enosburg Falls	VT	44.91	-72.802
Ensenada	NM	36.7309	-106.5368
Ensign	KS	37.6531	-100.2328
Ensley	FL	30.526	-87.2723
Enterprise	AL	31.3269	-85.844
Enterprise	KS	38.9034	-97.1164
Enterprise	MS	32.1725	-88.8158
Enterprise	NV	36.0091	-115.2278
Enterprise	OK	35.2248	-95.3769
Enterprise	OR	45.4258	-117.2788
Enterprise	UT	37.5716	-113.743
Enterprise	WV	39.4196	-80.2834
Entiat	WA	47.677	-120.2223
Enumclaw	WA	47.2022	-121.989
Enville	TN	35.3911	-88.4303
Eola	OR	44.9312	-123.1207
Eolia	MO	39.2379	-91.0132
Epes	AL	32.695	-88.142
Ephesus	GA	33.4069	-85.2568
Ephraim	UT	39.3562	-111.5847
Ephraim	WI	45.1677	-87.1726
Ephrata	PA	40.1809	-76.1802
Ephrata	WA	47.3123	-119.5343
Epping	ND	48.2817	-103.3578
Epping	NH	43.0349	-71.0984
Epps	LA	32.6038	-91.4814
Epworth	GA	34.951	-84.3808
Epworth	IA	42.4465	-90.9314
Equality	AL	32.7657	-86.1232
Equality	IL	37.7369	-88.3422
Erath	LA	29.9588	-92.0374
Erda	UT	40.6181	-112.3089
Erhard	MN	46.4817	-96.0962
Erick	OK	35.2156	-99.8687
Ericson	NE	41.7804	-98.6786
Erie	CO	40.0403	-105.0383
Erie	IL	41.6586	-90.0813
Erie	KS	37.5717	-95.2418
Erie	ND	47.1153	-97.3879
Erie	PA	42.1166	-80.0735
Erin	NY	42.1841	-76.6717
Erin	TN	36.3163	-87.7008
Erin Springs	OK	34.8107	-97.6053
Erlands Point	WA	47.6024	-122.6942
Erlanger	KY	39.0394	-84.6001
Erma	NJ	38.9948	-74.892
Ernest	PA	40.6789	-79.1658
Ernstville	MD	39.6304	-78.024
Eros	LA	32.3926	-92.4239
Erskine	MN	47.6632	-96.0167
Erwin	NC	35.3222	-78.6735
Erwin	SD	44.488	-97.4409
Erwin	TN	36.1458	-82.412
Erwinville	LA	30.541	-91.3885
Esbon	KS	39.8218	-98.4337
Escalante	UT	37.7649	-111.5984
Escalon	CA	37.7913	-120.9996
Escanaba	MI	45.7463	-87.0836
Escatawpa	MS	30.4906	-88.5441
Eschbach	WA	46.6651	-120.6325
Escobares	TX	26.4126	-98.96
Escondida	NM	34.1013	-106.8974
Escondido	CA	33.1331	-117.074
Escudilla Bonita	NM	34.1101	-109.0228
Eskdale	WV	38.0926	-81.4484
Esko	MN	46.71	-92.3721
Eskridge	KS	38.8595	-96.1053
Esmond	ND	48.0331	-99.7648
Esmont	VA	37.8285	-78.5921
Esparto	CA	38.6934	-122.024
Española	NM	36.004	-106.0701
Esperance	NY	42.7646	-74.2574
Esperance	WA	47.7932	-122.3491
Esperanza	PR	18.1023	-65.4797
Espino	PR	18.2793	-67.1198
Espy	PA	41.005	-76.4172
Essary Springs	TN	35.0113	-88.8025
Essex	CT	41.3566	-72.3935
Essex	IA	40.8328	-95.3053
Essex	IL	41.1831	-88.1924
Essex	MA	42.6405	-70.7712
Essex	MD	39.3014	-76.4444
Essex	MO	36.8118	-89.8626
Essex	MT	48.2849	-113.6107
Essex Fells	NJ	40.8281	-74.2762
Essex Junction	VT	44.4903	-73.1141
Essexville	MI	43.6123	-83.842
Essig	MN	44.3284	-94.6034
Estacada	OR	45.2982	-122.3324
Estancia	NM	34.7643	-106.0386
Estell Manor	NJ	39.3539	-74.7751
Estelle	LA	29.8415	-90.0942
Estelline	SD	44.5768	-96.9011
Estelline	TX	34.547	-100.4399
Ester	AK	64.8791	-148.0412
Esterbrook	WY	42.4061	-105.3859
Estero	FL	26.4256	-81.7995
Estes Park	CO	40.367	-105.5339
Estherville	IA	43.3997	-94.8342
Estherwood	LA	30.1816	-92.4633
Estill	SC	32.7539	-81.2412
Estill Springs	TN	35.2592	-86.1337
Esto	FL	30.9817	-85.643
Estral Beach	MI	41.986	-83.2359
Ethan	SD	43.5463	-97.9834
Ethel	MO	39.8938	-92.7407
Ethel	MS	33.1221	-89.465
Ethelsville	AL	33.4141	-88.2161
Ethete	WY	43.0008	-108.723
Ethridge	TN	35.3218	-87.3013
Etna	CA	41.4582	-122.8958
Etna	OH	39.9552	-82.6861
Etna	PA	40.4952	-79.9496
Etna	WY	43.0334	-111.0129
Etna Green	IN	41.2755	-86.0427
Eton	GA	34.8282	-84.7678
Etowah	AR	35.7158	-90.2307
Etowah	NC	35.3044	-82.5887
Etowah	OK	35.1259	-97.1704
Etowah	TN	35.3381	-84.5282
Etta	OK	35.8362	-94.903
Ettrick	VA	37.2473	-77.4308
Ettrick	WI	44.1696	-91.265
Eubank	KY	37.2784	-84.6526
Eucalyptus Hills	CA	32.8852	-116.945
Euclid	OH	41.5922	-81.5197
Eudora	AR	33.1189	-91.264
Eudora	KS	38.9347	-95.0941
Eudora	MS	34.831	-90.1488
Eufaula	AL	31.9099	-85.1527
Eufaula	OK	35.2921	-95.5864
Eugene	IN	39.9621	-87.4726
Eugene	MO	38.3571	-92.4019
Eugene	OR	44.0568	-123.119
Eugenio Saenz	TX	26.3583	-98.6331
Euharlee	GA	34.1436	-84.9328
Euless	TX	32.8494	-97.0786
Eulonia	GA	31.5334	-81.4361
Eunice	LA	30.4904	-92.4191
Eunice	NM	32.4361	-103.149
Eunola	AL	31.0314	-85.834
Eupora	MS	33.5426	-89.2793
Eureka	CA	40.7976	-124.1542
Eureka	IL	40.714	-89.277
Eureka	KS	37.826	-96.289
Eureka	MI	43.1036	-84.5136
Eureka	MO	38.4985	-90.6454
Eureka	MT	48.8789	-115.0492
Eureka	NC	35.5414	-77.8763
Eureka	NV	39.5112	-115.9658
Eureka	SD	45.7712	-99.6207
Eureka	TX	32.0068	-96.2706
Eureka	UT	39.9587	-112.1151
Eureka	WI	44.0116	-88.8414
Eureka Mill	SC	34.718	-81.1929
Eureka Roadhouse	AK	61.9585	-147.1551
Eureka Springs	AR	36.4108	-93.7449
Eustace	TX	32.3075	-96.0138
Eustis	FL	28.8572	-81.6768
Eustis	NE	40.6645	-100.0296
Eutaw	AL	32.8462	-87.9003
Eutawville	SC	33.3977	-80.3429
Eva	AL	34.3265	-86.7653
Eva	TN	36.0679	-88.0071
Evadale	TX	30.3266	-94.052
Evan	MN	44.3549	-94.8361
Evans	CO	40.3502	-104.7484
Evans	GA	33.5676	-82.1406
Evans	PA	40.7685	-80.0584
Evans Mills	NY	44.087	-75.8078
Evansburg	PA	40.1898	-75.4341
Evansdale	IA	42.4657	-92.2694
Evanston	IL	42.0464	-87.6944
Evanston	WY	41.2601	-110.9637
Evansville	AK	66.9329	-151.3701
Evansville	AR	35.7906	-94.4888
Evansville	IL	38.089	-89.9325
Evansville	IN	37.9877	-87.5347
Evansville	MN	46.006	-95.688
Evansville	WI	42.7781	-89.296
Evansville	WY	42.876	-106.2678
Evant	TX	31.4762	-98.1502
Evaro	MT	47.0739	-114.026
Evart	MI	43.8988	-85.2705
Evarts	KY	36.8651	-83.1925
Eveleth	MN	47.4749	-92.5496
Evendale	OH	39.2509	-84.4267
Evening Shade	AR	36.0699	-91.6219
Evening Shade	OK	35.621	-94.9054
Everest	KS	39.677	-95.4248
Everett	GA	31.3976	-81.637
Everett	MA	42.4059	-71.0546
Everett	PA	40.0109	-78.3559
Everett	WA	47.9654	-122.1899
Everetts	NC	35.8346	-77.1721
Everglades	FL	25.8578	-81.3865
Evergreen	AL	31.4332	-86.9761
Evergreen	CO	39.6356	-105.3381
Evergreen	LA	30.9528	-92.1052
Evergreen	MO	37.55	-92.5958
Evergreen	MT	48.2289	-114.2723
Evergreen	NC	34.4149	-78.9114
Evergreen	TX	26.4249	-99.0242
Evergreen Colony	SD	45.1217	-99.0425
Evergreen Park	IL	41.7213	-87.7013
Everly	IA	43.1651	-95.3175
Everman	TX	32.6288	-97.2842
Everson	PA	40.0906	-79.587
Everson	WA	48.9125	-122.3537
Everton	AR	36.1541	-92.9095
Everton	IN	39.5664	-85.0934
Everton	MO	37.3432	-93.7027
Ewa Beach	HI	21.3127	-158.0061
Ewa Gentry	HI	21.3344	-158.0262
Ewa Villages	HI	21.3417	-158.0389
Ewen	MI	46.5332	-89.2852
Ewing	IL	38.0894	-88.8522
Ewing	KY	38.4278	-83.8621
Ewing	MO	40.0087	-91.7147
Ewing	NE	42.2589	-98.3439
Ewing	VA	36.6375	-83.4295
Excel	AL	31.4264	-87.3437
Excello	MO	39.6314	-92.4722
Excelsior	MN	44.9027	-93.5664
Excelsior Estates	MO	39.3899	-94.2082
Excelsior Springs	MO	39.3399	-94.241
Excursion Inlet	AK	58.4151	-135.3455
Exeland	WI	45.6674	-91.2415
Exeter	CA	36.2941	-119.146
Exeter	IL	39.7191	-90.496
Exeter	MO	36.6707	-93.9399
Exeter	NE	40.6445	-97.4488
Exeter	NH	42.977	-70.9455
Exeter	PA	41.3332	-75.8212
Exira	IA	41.5914	-94.8813
Exline	IA	40.6491	-92.8432
Exmore	VA	37.5295	-75.8283
Experiment	GA	33.286	-84.2746
Export	PA	40.4169	-79.6231
Exton	PA	40.0299	-75.6331
Eyers Grove	PA	41.0955	-76.5196
Eyota	MN	43.9883	-92.2321
Ezel	KY	37.8914	-83.4435
Fabens	TX	31.514	-106.1453
Fabius	NY	42.8347	-75.9848
Fabrica	TX	28.742	-100.4926
Faceville	GA	30.7537	-84.6372
Factoryville	PA	41.56	-75.7826
Fair Bluff	NC	34.3126	-79.0331
Fair Grove	MO	37.3833	-93.1522
Fair Haven	NJ	40.3619	-74.0388
Fair Haven	NY	43.3232	-76.7047
Fair Haven	VT	43.5928	-73.2689
Fair Haven Colony	MT	47.4041	-111.6294
Fair Lakes	VA	38.8531	-77.3893
Fair Lawn	NJ	40.9358	-74.1175
Fair Oaks	AR	35.248	-91.036
Fair Oaks	CA	38.6502	-121.251
Fair Oaks	GA	33.92	-84.5444
Fair Oaks	IN	41.0746	-87.2573
Fair Oaks	OK	36.159	-95.6907
Fair Oaks	OR	43.4109	-123.2195
Fair Oaks	VA	38.8651	-77.3574
Fair Oaks Ranch	TX	29.7461	-98.6381
Fair Plain	MI	42.0819	-86.4535
Fair Play	MO	37.6336	-93.5772
Fair Play	SC	34.5081	-82.9868
Fairacres	NM	32.3047	-106.8366
Fairbank	IA	42.6401	-92.0478
Fairbanks	AK	64.8365	-147.6517
Fairbanks	IN	39.2182	-87.5229
Fairbanks Ranch	CA	32.9916	-117.1866
Fairborn	OH	39.7996	-84.0085
Fairburn	GA	33.5478	-84.5873
Fairburn	SD	43.6869	-103.2087
Fairbury	IL	40.7462	-88.5156
Fairbury	NE	40.1447	-97.1765
Fairchance	PA	39.8251	-79.754
Fairchild	WI	44.6052	-90.9567
Fairchild AFB	WA	47.6186	-117.6484
Fairchilds	TX	29.4366	-95.777
Fairdale	ND	48.49	-98.2312
Fairdale	PA	39.8932	-79.9667
Fairdealing	MO	36.6631	-90.6045
Fairfax	CA	37.9885	-122.5952
Fairfax	IA	41.9255	-91.7778
Fairfax	MN	44.5283	-94.723
Fairfax	MO	40.3395	-95.392
Fairfax	OH	39.1432	-84.3972
Fairfax	OK	36.5701	-96.7079
Fairfax	SC	32.9594	-81.2362
Fairfax	SD	43.028	-98.8889
Fairfax	VA	38.8532	-77.299
Fairfax	VT	44.6713	-73.0093
Fairfax Station	VA	38.7948	-77.3385
Fairfield	AL	33.4748	-86.9194
Fairfield	CA	38.2621	-122.0324
Fairfield	IA	41.0064	-91.9666
Fairfield	ID	43.348	-114.8008
Fairfield	IL	38.3806	-88.3725
Fairfield	KY	37.9312	-85.3861
Fairfield	ME	44.5903	-69.6052
Fairfield	MT	47.6154	-111.9814
Fairfield	NC	35.5504	-76.2265
Fairfield	NE	40.4323	-98.1032
Fairfield	OH	39.3314	-84.5427
Fairfield	OK	35.8375	-94.6082
Fairfield	PA	39.789	-77.3698
Fairfield	TN	36.6209	-86.3425
Fairfield	TX	31.7174	-96.1705
Fairfield	UT	40.236	-112.0752
Fairfield	VA	37.8828	-79.2829
Fairfield	WA	47.3848	-117.1748
Fairfield Bay	AR	35.6011	-92.2662
Fairfield Beach	OH	39.9179	-82.4806
Fairfield Glade	TN	36.0038	-84.8727
Fairfield Harbour	NC	35.0695	-76.9584
Fairfield Plantation	GA	33.6447	-84.9284
Fairfield University	CT	41.159	-73.2571
Fairford	AL	31.178	-88.0728
Fairforest	SC	34.9471	-82.0182
Fairgarden	TN	35.8982	-83.412
Fairgrove	MI	43.5245	-83.5434
Fairhaven	CA	40.7883	-124.2014
Fairhaven	MN	45.324	-94.2055
Fairhope	AL	30.5209	-87.8791
Fairhope	PA	40.115	-79.8388
Fairland	IN	39.5848	-85.8624
Fairland	MD	39.0808	-76.9525
Fairland	OK	36.7514	-94.8473
Fairlawn	OH	41.131	-81.6223
Fairlawn	VA	37.1452	-80.5438
Fairlea	WV	37.7752	-80.4587
Fairlee	MD	39.2259	-76.1663
Fairlee	VT	43.8938	-72.1591
Fairless Hills	PA	40.1777	-74.851
Fairmead	CA	37.0775	-120.1937
Fairmont	IL	38.6465	-90.1002
Fairmont	MN	43.6448	-94.464
Fairmont	NC	34.4948	-79.1132
Fairmont	NE	40.6336	-97.585
Fairmont	OK	36.356	-97.7055
Fairmont	WV	39.4769	-80.1491
Fairmount	CO	39.7926	-105.1712
Fairmount	GA	34.4386	-84.6994
Fairmount	IL	40.0456	-87.8293
Fairmount	IN	40.4173	-85.6477
Fairmount	MD	38.1098	-75.8206
Fairmount	ND	46.0547	-96.6029
Fairmount	NY	43.0414	-76.2485
Fairmount	TN	35.1865	-85.3302
Fairmount Heights	MD	38.9016	-76.9153
Fairplains	NC	36.1929	-81.1515
Fairplay	CO	39.2243	-105.9984
Fairplay	GA	33.6182	-84.8624
Fairplay	MD	39.5357	-77.7463
Fairport	IA	41.4397	-90.9241
Fairport	NY	43.0995	-77.4431
Fairport Harbor	OH	41.7476	-81.2728
Fairton	NJ	39.3734	-75.2088
Fairview	AL	34.2502	-86.6777
Fairview	CA	37.6777	-122.0444
Fairview	GA	34.9295	-85.294
Fairview	IL	40.6547	-90.1832
Fairview	IN	40.2985	-85.1982
Fairview	KS	39.8396	-95.7281
Fairview	KY	36.8422	-87.3108
Fairview	MD	39.7111	-77.8406
Fairview	MO	36.8173	-94.0866
Fairview	MT	47.852	-104.0509
Fairview	NC	35.156	-80.5244
Fairview	NJ	40.3653	-74.0806
Fairview	NY	41.7321	-73.9124
Fairview	OH	40.0573	-81.2349
Fairview	OK	36.2706	-98.477
Fairview	OR	45.5476	-122.4368
Fairview	PA	42.0255	-80.2547
Fairview	SD	43.222	-96.4874
Fairview	TN	35.9824	-87.127
Fairview	TX	33.1405	-96.613
Fairview	UT	39.63	-111.4369
Fairview	VA	36.8292	-78.4653
Fairview	WV	39.5927	-80.2468
Fairview	WY	42.6871	-110.9866
Fairview Beach	VA	38.3282	-77.2423
Fairview Crossroads	SC	33.7622	-81.3595
Fairview Heights	IL	38.5953	-90.0047
Fairview Park	IN	39.6821	-87.4143
Fairview Park	OH	41.442	-81.853
Fairview Shores	FL	28.6005	-81.3978
Fairview-Ferndale	PA	40.7806	-76.574
Fairwater	WI	43.7425	-88.8669
Fairway	KS	39.0245	-94.6287
Fairwood	MD	38.9547	-76.7765
Fairwood	WA	47.4468	-122.1429
Faison	NC	35.1165	-78.1363
Faith	NC	35.59	-80.4583
Faith	SD	45.0258	-102.0363
Fajardo	PR	18.3333	-65.6576
Falcon	MS	34.3911	-90.2556
Falcon	NC	35.1948	-78.6539
Falcon	TX	26.5651	-99.1342
Falcon Heights	MN	44.9881	-93.1747
Falcon Heights	OR	42.1314	-121.7566
Falcon Heights	TX	26.5604	-99.1225
Falcon Lake Estates	TX	26.8719	-99.2574
Falcon Mesa	TX	26.8706	-99.2917
Falconaire	TX	26.5511	-99.1169
Falconer	NY	42.1191	-79.1969
Falfurrias	TX	27.2244	-98.1452
Falkland	NC	35.6985	-77.5129
Falkner	MS	34.8393	-88.9484
Falkville	AL	34.377	-86.9095
Fall	WA	47.5694	-121.9137
Fall Branch	TN	36.4162	-82.6242
Fall Creek	IL	39.7814	-91.3032
Fall Creek	WI	44.764	-91.2778
Fall River	KS	37.6078	-96.0286
Fall River	MA	41.7254	-71.0942
Fall River	WI	43.3859	-89.0455
Fall River Mills	CA	41.0072	-121.4411
Fallbrook	CA	33.3742	-117.2204
Falling Spring	WV	37.9924	-80.357
Falling Water	TN	35.1959	-85.2594
Falling Waters	WV	39.5638	-77.8875
Fallis	OK	35.7493	-97.1182
Fallon	MT	46.837	-105.1275
Fallon	NV	39.4737	-118.7779
Fallon Station	NV	39.415	-118.7165
Falls	CT	41.9576	-73.3562
Falls	NE	40.0622	-95.599
Falls	OR	44.8648	-123.4376
Falls	TX	28.9817	-98.0216
Falls Church	VA	38.8847	-77.1756
Falls Creek	PA	41.142	-78.8069
Falls Mills	VA	37.2791	-81.3062
Falls View	WV	38.1309	-81.2548
Fallsburg	NY	41.739	-74.6139
Fallston	MD	39.5338	-76.4385
Fallston	NC	35.4294	-81.5022
Fallston	PA	40.7268	-80.3137
Falman	TX	27.928	-97.1713
Falmouth	KY	38.6718	-84.3309
Falmouth	MA	41.5514	-70.6088
Falmouth	ME	43.716	-70.2311
Falmouth	MI	44.2398	-85.0801
Falmouth	PA	40.1299	-76.7024
Falmouth	VA	38.3302	-77.4659
Falmouth Foreside	ME	43.7323	-70.218
False Pass	AK	54.8724	-163.3343
Falun	KS	38.6744	-97.7511
Fancy Farm	KY	36.8007	-88.7937
Fancy Gap	VA	36.6713	-80.7011
Fannett	TX	29.9263	-94.2433
Fanning Springs	FL	29.5881	-82.9251
Fanshawe	OK	34.962	-94.9112
Fanwood	NJ	40.6417	-74.3857
Far Hills	NJ	40.6909	-74.6215
Farber	MO	39.2742	-91.5767
Fargo	AR	34.954	-91.1797
Fargo	GA	30.6869	-82.5714
Fargo	ND	46.8647	-96.8291
Fargo	OK	36.3742	-99.6222
Faribault	MN	44.2997	-93.2789
Farina	IL	38.8298	-88.7809
Farley	IA	42.4437	-91.0092
Farley	KY	37.04	-88.5729
Farley	MO	39.2883	-94.8285
Farlington	KS	37.6154	-94.8227
Farm Loop	AK	61.6351	-149.1552
Farmer	IL	40.2481	-88.6418
Farmer	SD	43.7253	-97.689
Farmers	KY	38.1372	-83.543
Farmers Branch	TX	32.9278	-96.8785
Farmers Loop	AK	64.9082	-147.6986
Farmersburg	IA	42.9593	-91.3667
Farmersburg	IN	39.2525	-87.3807
Farmersville	CA	36.3047	-119.2086
Farmersville	IL	39.4407	-89.6525
Farmersville	OH	39.6787	-84.4274
Farmersville	PA	40.1242	-76.1521
Farmersville	TX	33.1616	-96.3607
Farmerville	LA	32.7751	-92.4005
Farmingdale	ME	44.251	-69.7835
Farmingdale	NJ	40.1984	-74.1701
Farmingdale	NY	40.7328	-73.4468
Farmington	AR	36.0366	-94.2525
Farmington	CA	37.9299	-121.0044
Farmington	DE	38.8699	-75.579
Farmington	IA	40.6388	-91.739
Farmington	IL	40.697	-90.0023
Farmington	KY	36.6692	-88.5286
Farmington	ME	44.6684	-70.144
Farmington	MI	42.4614	-83.3784
Farmington	MN	44.6592	-93.1687
Farmington	MO	37.7825	-90.4273
Farmington	MS	34.9226	-88.4461
Farmington	NC	36.0085	-80.5357
Farmington	NH	43.3994	-71.0724
Farmington	NM	36.7538	-108.1805
Farmington	PA	39.8082	-79.5629
Farmington	UT	40.9847	-111.9063
Farmington	WA	47.0887	-117.0464
Farmington	WV	39.5122	-80.2504
Farmington Hills	MI	42.4856	-83.376
Farmingville	NY	40.839	-73.0405
Farmland	IN	40.1895	-85.1273
Farmville	NC	35.595	-77.5906
Farmville	VA	37.2961	-78.4004
Farnam	NE	40.7065	-100.2155
Farner	TN	35.1544	-84.319
Farnham	NY	42.5951	-79.0809
Farnhamville	IA	42.2765	-94.4077
Farnsworth	TX	36.3111	-100.9683
Farr West	UT	41.3015	-112.0318
Farragut	IA	40.7201	-95.4808
Farragut	TN	35.8762	-84.18
Farrell	MS	34.2617	-90.675
Farrell	PA	41.2111	-80.4973
Farson	WY	42.1544	-109.4248
Farwell	MI	43.8368	-84.8673
Farwell	MN	45.7523	-95.6189
Farwell	NE	41.2156	-98.6281
Farwell	PA	41.3332	-77.7213
Farwell	TX	34.3856	-103.0373
Fate	TX	32.9427	-96.3873
Faucett	MO	39.6002	-94.7975
Faulkton	SD	45.0342	-99.1267
Faunsdale	AL	32.4576	-87.5938
Fawn Grove	PA	39.7312	-76.4521
Fawn Lake Forest	PA	41.5142	-75.0544
Faxon	OK	34.4603	-98.5794
Faxon	PA	41.2557	-76.9771
Fay	OK	35.8161	-98.6587
Fayette	AL	33.6942	-87.8312
Fayette	IA	42.8418	-91.8038
Fayette	MO	39.1473	-92.6857
Fayette	MS	31.7122	-91.0621
Fayette	OH	41.6728	-84.3284
Fayette	PA	40.1007	-79.8383
Fayette	UT	39.2246	-111.8542
Fayetteville	AL	33.1681	-86.4428
Fayetteville	AR	36.0715	-94.1666
Fayetteville	GA	33.4491	-84.4728
Fayetteville	IL	38.3778	-89.7971
Fayetteville	NC	35.0828	-78.9735
Fayetteville	NY	43.0308	-75.9984
Fayetteville	OH	39.1854	-83.932
Fayetteville	PA	39.9114	-77.5651
Fayetteville	TN	35.1502	-86.5623
Fayetteville	TX	29.9063	-96.6759
Fayetteville	WV	38.0641	-81.1087
Faywood	NM	32.6246	-107.8753
Fearrington	NC	35.7983	-79.079
Feasterville	PA	40.154	-74.9916
Feather Sound	FL	27.91	-82.6888
Federal Dam	MN	47.2402	-94.212
Federal Heights	CO	39.865	-105.0153
Federal Way	WA	47.3116	-122.3378
Federalsburg	MD	38.6923	-75.7725
Fedora	SD	44.0067	-97.7896
Felicity	OH	38.8388	-84.0985
Felida	WA	45.7143	-122.7127
Fellows	CA	35.1779	-119.5472
Fellsburg	PA	40.1842	-79.827
Fellsmere	FL	27.7212	-80.6099
Felsenthal	AR	33.0608	-92.149
Felt	OK	36.5634	-102.7948
Felton	CA	37.0392	-122.0808
Felton	DE	39.0126	-75.5766
Felton	MN	47.075	-96.5057
Felton	PA	39.8571	-76.5611
Felts Mills	NY	44.0124	-75.7701
Fence Lake	NM	34.6534	-108.6738
Fenelton	PA	40.8724	-79.7287
Fennimore	WI	42.9794	-90.6492
Fennville	MI	42.5947	-86.1051
Fenton	IA	43.2184	-94.4279
Fenton	LA	30.3643	-92.917
Fenton	MI	42.8006	-83.7177
Fenton	MO	38.5285	-90.4507
Fenwick	CT	41.2711	-72.3546
Fenwick	WV	38.2299	-80.581
Fenwick Island	DE	38.4603	-75.0533
Fenwood	WI	44.8658	-90.0146
Ferdinand	ID	46.1519	-116.39
Ferdinand	IN	38.228	-86.8625
Fergus Falls	MN	46.285	-96.0761
Ferguson	IA	41.9386	-92.8629
Ferguson	KY	37.0628	-84.5986
Ferguson	MO	38.7488	-90.2958
Fern Acres	HI	19.5082	-155.0785
Fern Forest	HI	19.4647	-155.1324
Fern Park	FL	28.6482	-81.3456
Fern Prairie	WA	45.637	-122.3963
Fernan Lake	ID	47.6723	-116.7476
Fernandina Beach	FL	30.6581	-81.4515
Fernando Salinas	TX	26.3979	-98.8311
Ferndale	CA	40.5781	-124.2612
Ferndale	FL	28.6195	-81.6929
Ferndale	MD	39.187	-76.6331
Ferndale	MI	42.4592	-83.1314
Ferndale	PA	40.2905	-78.9198
Ferndale	WA	48.8526	-122.5886
Ferney	SD	45.3346	-98.0939
Fernley	NV	39.5648	-119.1894
Fernville	PA	41.002	-76.4774
Fernwood	ID	47.1151	-116.3865
Fernwood	MS	31.1861	-90.4571
Ferrelview	MO	39.3143	-94.6653
Ferrer	PR	18.4054	-67.0672
Ferriday	LA	31.6342	-91.5562
Ferris	IL	40.4695	-91.1683
Ferris	TX	32.5367	-96.6755
Ferron	UT	39.0916	-111.1336
Ferrum	VA	36.9385	-79.995
Ferry	AK	64.0496	-148.9206
Ferry Pass	FL	30.5211	-87.1864
Ferrysburg	MI	43.0875	-86.227
Ferryville	WI	43.3533	-91.0957
Fertile	IA	43.2623	-93.4232
Fertile	MN	47.5307	-96.2816
Fessenden	ND	47.6493	-99.627
Festus	MO	38.2194	-90.4097
Fetters Hot Springs-Agua Caliente	CA	38.3275	-122.4871
Fiddletown	CA	38.5069	-120.7601
Fidelis	FL	30.9305	-87.0307
Fidelity	IL	39.1546	-90.1645
Fidelity	MO	37.0817	-94.3096
Fieldale	VA	36.7009	-79.9424
Fieldbrook	CA	40.973	-124.0286
Fielding	UT	41.8124	-112.1173
Fieldon	IL	39.1087	-90.4996
Fields Landing	CA	40.7242	-124.2186
Fieldsboro	NJ	40.1355	-74.7334
Fife	WA	47.2323	-122.3506
Fife Heights	WA	47.2607	-122.346
Fife Lake	MI	44.5758	-85.3478
Fifth Street	TX	29.598	-95.5513
Fifth Ward	LA	31.1207	-92.1584
Fifty Lakes	MN	46.7655	-94.1178
Fifty-Six	AR	35.9635	-92.2334
Filer	ID	42.5651	-114.6061
Filer	MI	44.2147	-86.2888
Filley	NE	40.2852	-96.5339
Fillmore	CA	34.399	-118.9175
Fillmore	IL	39.1147	-89.2789
Fillmore	IN	39.6697	-86.7532
Fillmore	MO	40.0253	-94.9731
Fillmore	NY	42.4659	-78.1105
Fillmore	UT	38.9642	-112.3386
Fincastle	KY	38.3082	-85.5415
Fincastle	TN	36.4038	-84.0479
Fincastle	VA	37.5016	-79.8748
Finderne	NJ	40.5613	-74.5742
Findlay	IL	39.5223	-88.7546
Findlay	OH	41.0474	-83.6381
Finesville	NJ	40.6116	-75.1715
Fingal	ND	46.7625	-97.7932
Finger	TN	35.357	-88.617
Fingerville	SC	35.1351	-82.0004
Finklea	SC	34.0989	-78.9858
Finland	MN	47.4321	-91.256
Finlayson	MN	46.2104	-92.9304
Finley	ND	47.5125	-97.8373
Finley	OK	34.3273	-95.4977
Finley	TN	36.0357	-89.4799
Finley	WA	46.1694	-119.0447
Finley Point	MT	47.7495	-114.075
Finleyville	PA	40.2528	-80.002
Finneytown	OH	39.216	-84.5146
Finzel	MD	39.7017	-78.952
Fircrest	WA	47.2307	-122.5157
Fire Island	NY	40.6371	-73.2033
Firebaugh	CA	36.8537	-120.4537
Firestone	CO	40.1557	-104.9486
First Mesa	AZ	35.8317	-110.3689
Firth	ID	43.3058	-112.1835
Firth	NE	40.5355	-96.6042
Firthcliffe	NY	41.442	-74.0331
Fish Camp	CA	37.4799	-119.6409
Fish Hawk	FL	27.8493	-82.2151
Fish Lake	IN	41.5575	-86.5455
Fish Lake	MN	43.8386	-95.047
Fish Springs	NV	38.9536	-119.6511
Fisher	AR	35.4914	-90.9725
Fisher	IL	40.3157	-88.3503
Fisher	LA	31.4933	-93.4597
Fisher	MN	47.7992	-96.7995
Fisher Island	FL	25.7617	-80.1423
Fishers	IN	39.9618	-85.9684
Fishers Hill	VA	38.9886	-78.4035
Fishers Island	NY	41.2677	-71.9928
Fishers Landing	NY	44.2811	-76.0082
Fishersburg	IN	40.0715	-85.8605
Fishersville	VA	38.1023	-78.9862
Fisherville	PA	40.4726	-78.1698
Fishhook	AK	61.7312	-149.2836
Fishing Creek	MD	38.337	-76.2217
Fishkill	NY	41.5339	-73.8931
Fishtail	MT	45.4481	-109.5084
Fisk	MO	36.7823	-90.2075
Fiskdale	MA	42.1247	-72.1109
Fitchburg	MA	42.602	-71.8159
Fitchburg	WI	42.9858	-89.4253
Fithian	IL	40.1144	-87.875
Fittstown	OK	34.609	-96.6405
Fitzgerald	GA	31.713	-83.2522
Fitzhugh	OK	34.6576	-96.7669
Fitzpatrick	AL	32.2104	-85.8737
Five Corners	WA	45.6892	-122.5706
Five Forks	SC	34.8099	-82.2229
Five Points	AL	33.0173	-85.3516
Five Points	FL	30.2201	-82.6448
Five Points	NC	35.0154	-79.3513
Five Points	OH	39.5595	-84.1868
Fivepointville	PA	40.1827	-76.0633
Flagler	CO	39.2966	-103.0646
Flagler Beach	FL	29.4739	-81.131
Flagler Estates	FL	29.6484	-81.4577
Flagstaff	AZ	35.1852	-111.6207
Flagtown	NJ	40.5225	-74.691
Flaming Gorge	UT	40.8892	-109.4759
Flanagan	IL	40.8774	-88.8588
Flanders	NJ	40.8439	-74.7098
Flanders	NY	40.8888	-72.6042
Flandreau	SD	44.0455	-96.6018
Flasher	ND	46.4521	-101.2329
Flat	AK	62.4414	-158.0406
Flat	TX	31.3093	-97.6241
Flat Lick	KY	36.8345	-83.7616
Flat Rock	IL	38.9037	-87.6734
Flat Rock	IN	39.3619	-85.8314
Flat Rock	MI	42.0979	-83.2698
Flat Rock	NC	35.2668	-82.4516
Flat Rock	OH	41.2355	-82.8592
Flat Top Mountain	TN	35.3319	-85.2
Flat Willow Colony	MT	46.7252	-108.4882
Flatonia	TX	29.6897	-97.1052
Flatwoods	KY	38.5231	-82.7193
Flatwoods	WV	38.717	-80.6525
Flaxton	ND	48.8963	-102.3911
Flaxville	MT	48.8045	-105.1736
Fleetwood	PA	40.4565	-75.8216
Fleischmanns	NY	42.1549	-74.5348
Fleming	CO	40.6821	-102.8396
Fleming	MO	39.1955	-94.0521
Fleming Island	FL	30.099	-81.7119
Fleming-Neon	KY	37.199	-82.7033
Flemingsburg	KY	38.4246	-83.7405
Flemington	GA	31.8494	-81.5619
Flemington	MO	37.8039	-93.5014
Flemington	NJ	40.5086	-74.8599
Flemington	PA	41.1272	-77.4702
Flemington	WV	39.2666	-80.1285
Flensburg	MN	45.9476	-94.5305
Fletcher	NC	35.4329	-82.5074
Fletcher	OH	40.1418	-84.1119
Fletcher	OK	34.8237	-98.2314
Flint	MI	43.0244	-83.692
Flint Creek	OK	36.1769	-94.7467
Flint Hill	MO	38.8633	-90.8695
Flint Hill	VA	38.7656	-78.1035
Flinton	PA	40.7161	-78.5179
Flintstone	MD	39.7035	-78.5758
Flintville	TN	35.0602	-86.4165
Flippin	AR	36.2773	-92.5935
Flomaton	AL	31.0148	-87.256
Floodwood	MN	46.9106	-92.9059
Flor del Rio	TX	26.4013	-98.9015
Flora	IL	38.6656	-88.4738
Flora	IN	40.5455	-86.5226
Flora	MS	32.5427	-90.3137
Flora Vista	NM	36.8031	-108.0902
Floral	AR	35.5889	-91.7589
Floral	FL	28.7067	-82.3067
Floral Park	NY	40.722	-73.7028
Florala	AL	31.0224	-86.3182
Floraville	IL	38.376	-90.056
Flordell Hills	MO	38.7174	-90.2648
Florence	AL	34.8303	-87.6661
Florence	AZ	33.0694	-111.414
Florence	CO	38.3796	-105.1002
Florence	IL	39.6284	-90.6128
Florence	IN	38.7826	-84.9258
Florence	KS	38.2431	-96.9292
Florence	KY	38.9934	-84.6482
Florence	MN	44.2372	-96.0519
Florence	MS	32.1556	-90.1225
Florence	MT	46.6345	-114.0813
Florence	NJ	40.1192	-74.8088
Florence	OR	43.9916	-124.1065
Florence	SC	34.1789	-79.7922
Florence	SD	45.0548	-97.3263
Florence	TX	30.8413	-97.7918
Florence	WI	45.9279	-88.2352
Florence-Graham	CA	33.9682	-118.2447
Floresville	TX	29.1467	-98.1652
Florham Park	NJ	40.776	-74.3943
Florida	FL	25.4441	-80.4677
Florida	MO	39.493	-91.7906
Florida	NY	41.3306	-74.3542
Florida	OH	41.3238	-84.2002
Florida	PR	18.3645	-66.5613
Florida Gulf Coast University	FL	26.4677	-81.7637
Florida Ridge	FL	27.5835	-80.3835
Floridatown	FL	30.5824	-87.1609
Florien	LA	31.4575	-93.4592
Florin	CA	38.4832	-121.4043
Floris	IA	40.8645	-92.3326
Floris	VA	38.9294	-77.4091
Florissant	CO	38.9446	-105.2899
Florissant	MO	38.7997	-90.3271
Floriston	CA	39.3929	-120.0151
Flossmoor	IL	41.5391	-87.6857
Flournoy	CA	39.9283	-122.4458
Flourtown	PA	40.1052	-75.2069
Flovilla	GA	33.2524	-83.9029
Flowella	TX	27.22	-98.0645
Flower Hill	MD	39.1684	-77.1844
Flower Hill	NY	40.8075	-73.6756
Flower Mound	TX	33.0379	-97.1134
Floweree	MT	47.7248	-111.0253
Flowery Branch	GA	34.1713	-83.9187
Flowing Springs	AZ	34.3093	-111.3347
Flowing Wells	AZ	32.2938	-111.0111
Flowood	MS	32.3361	-90.0729
Floyd	AR	35.1989	-91.9645
Floyd	IA	43.1282	-92.7399
Floyd	NM	34.2286	-103.5761
Floyd	VA	36.9122	-80.3181
Floyd Hill	CO	39.7197	-105.4349
Floydada	TX	33.9835	-101.3368
Floydale	SC	34.3211	-79.337
Floyds Knobs	IN	38.3333	-85.8848
Flushing	MI	43.0628	-83.8426
Flushing	OH	40.1482	-81.0644
Flute Springs	OK	35.6267	-94.8
Fluvanna	TX	32.8832	-101.1415
Fly Creek	NY	42.7194	-74.9842
Flying Hills	PA	40.2779	-75.9132
Fobes Hill	WA	47.9392	-122.1341
Folcroft	PA	39.8882	-75.2758
Foley	AL	30.397	-87.6642
Foley	MN	45.6636	-93.9095
Foley	MO	39.0454	-90.7408
Folkston	GA	30.8391	-82.0073
Follansbee	WV	40.337	-80.5972
Follett	TX	36.434	-100.1408
Folly Beach	SC	32.6693	-79.9606
Folsom	CA	38.6666	-121.1416
Folsom	LA	30.6324	-90.1961
Folsom	NJ	39.5967	-74.8432
Folsom	NM	36.8478	-103.9176
Folsom	PA	39.8924	-75.3287
Folsomville	IN	38.13	-87.1619
Fond du Lac	WI	43.7722	-88.4403
Fonda	IA	42.5817	-94.8455
Fonda	NY	42.9534	-74.3729
Fontana	CA	34.1097	-117.4629
Fontana	KS	38.4215	-94.8447
Fontana Dam	NC	35.4328	-83.8248
Fontana-on-Geneva Lake	WI	42.5452	-88.566
Fontanelle	IA	41.29	-94.5602
Fontanelle	NE	41.5383	-96.4272
Fontanet	IN	39.5714	-87.2456
Fontenelle	WY	42.0033	-110.0622
Foosland	IL	40.3611	-88.4291
Foot of Ten	PA	40.4181	-78.4616
Foothill Farms	CA	38.6867	-121.3475
Foots Creek	OR	42.3881	-123.141
Footville	WI	42.6715	-89.2084
Forada	MN	45.7887	-95.3568
Foraker	OK	36.8728	-96.5692
Forbes	ND	45.9425	-98.782
Forbestown	CA	39.5276	-121.2662
Force	PA	41.2593	-78.5041
Ford	CA	35.1647	-119.4584
Ford	KS	37.6367	-99.7538
Ford	PA	40.7696	-79.533
Ford Cliff	PA	40.7608	-79.5358
Ford Heights	IL	41.5109	-87.5814
Fordham Colony	SD	44.7677	-97.9069
Fordland	MO	37.1546	-92.9419
Fordoche	LA	30.594	-91.6179
Fords	NJ	40.536	-74.3135
Fords Creek Colony	MT	47.131	-108.9167
Fords Prairie	WA	46.7491	-123.0037
Fordsville	KY	37.6348	-86.7183
Fordville	ND	48.2166	-97.7954
Fordyce	AR	33.8182	-92.417
Fordyce	NE	42.6982	-97.3626
Foreman	AR	33.7195	-94.3977
Forest	FL	28.6615	-81.4449
Forest	IA	43.2571	-93.6366
Forest	IL	40.3722	-89.8325
Forest	IN	40.3739	-86.3323
Forest	LA	32.7924	-91.4126
Forest	MO	39.983	-95.1883
Forest	MS	32.3598	-89.4759
Forest	NC	35.3347	-81.8708
Forest	OH	40.8044	-83.5145
Forest	PA	41.6527	-75.4692
Forest	VA	37.3749	-79.2771
Forest Acres	SC	34.0331	-80.9732
Forest Glen	MD	39.0189	-77.0451
Forest Grove	OR	45.5248	-123.1099
Forest Heights	MD	38.8038	-77.0117
Forest Heights	TX	30.235	-93.761
Forest Hill	LA	31.0499	-92.5253
Forest Hill	MT	48.1159	-114.2625
Forest Hill	TX	32.6619	-97.2662
Forest Hills	KY	38.2168	-85.5856
Forest Hills	MI	42.9602	-85.4897
Forest Hills	NC	35.2958	-83.1954
Forest Hills	PA	40.4251	-79.8545
Forest Hills	TN	36.07	-86.8362
Forest Home	NY	42.4519	-76.4685
Forest Junction	WI	44.2148	-88.1496
Forest Lake	IL	42.2118	-88.0525
Forest Lake	MN	45.2508	-92.9669
Forest Lake	PA	41.8882	-75.9594
Forest Lakes	AZ	34.3299	-110.8107
Forest Meadows	CA	38.1718	-120.3977
Forest Oaks	NC	35.9885	-79.708
Forest Park	GA	33.6205	-84.3582
Forest Park	IL	41.8684	-87.8157
Forest Park	OH	39.2862	-84.526
Forest Park	OK	35.5096	-97.4469
Forest Ranch	CA	39.8952	-121.6705
Forest River	ND	48.2166	-97.4703
Forest View	IL	41.8091	-87.7731
Foresta	CA	37.6988	-119.7483
Forestbrook	SC	33.7242	-78.9678
Forestburg	SD	44.0212	-98.1032
Forestdale	AL	33.5737	-86.9
Forestdale	MA	41.6835	-70.5108
Foresthill	CA	39.0053	-120.8314
Foreston	MN	45.727	-93.7089
Foreston	SC	33.6368	-80.0607
Forestville	CA	38.4825	-122.8899
Forestville	MD	38.8517	-76.8708
Forestville	MI	43.6599	-82.6126
Forestville	NY	42.4691	-79.1755
Forestville	OH	39.0695	-84.339
Forestville	PA	41.1021	-80.0014
Forestville	VA	38.7146	-78.7232
Forestville	WI	44.6909	-87.4784
Forgan	OK	36.907	-100.538
Foristell	MO	38.8144	-90.959
Forked River	NJ	39.8258	-74.1808
Forkland	AL	32.6474	-87.8674
Forks	WA	47.9528	-124.3903
Forksville	PA	41.4896	-76.6028
Forman	ND	46.1038	-97.6371
Formoso	KS	39.7785	-97.9929
Forney	TX	32.7426	-96.4529
Forrest	AR	35.0136	-90.7932
Forrest	IL	40.7511	-88.4097
Forreston	IL	42.1272	-89.5784
Forsan	TX	32.1103	-101.3668
Forsgate	NJ	40.3493	-74.4678
Forsyth	GA	33.0394	-83.9344
Forsyth	IL	39.9261	-88.9641
Forsyth	MO	36.6853	-93.1027
Forsyth	MT	46.2679	-106.6726
Fort Ann	NY	43.4157	-73.4905
Fort Apache	AZ	33.7901	-109.9886
Fort Ashby	WV	39.4924	-78.7722
Fort Atkinson	IA	43.1443	-91.9345
Fort Atkinson	WI	42.924	-88.8455
Fort Belknap Agency	MT	48.4301	-108.68
Fort Belvoir	VA	38.7131	-77.1445
Fort Benton	MT	47.829	-110.6558
Fort Bidwell	CA	41.8633	-120.1594
Fort Bliss	TX	31.8397	-106.3747
Fort Braden	FL	30.426	-84.5427
Fort Bragg	CA	39.4398	-123.8018
Fort Branch	IN	38.2458	-87.5732
Fort Bridger	WY	41.3183	-110.3894
Fort Calhoun	NE	41.4562	-96.0263
Fort Campbell North	KY	36.6632	-87.4765
Fort Carson	CO	38.6874	-104.7489
Fort Chiswell	VA	36.9447	-80.9561
Fort Clark Springs	TX	29.2938	-100.4255
Fort Cobb	OK	35.1153	-98.4453
Fort Coffee	OK	35.2942	-94.5714
Fort Collins	CO	40.5482	-105.0648
Fort Covington	NY	44.9758	-74.4999
Fort Davis	TX	30.5789	-103.8947
Fort Defiance	AZ	35.7475	-109.068
Fort Denaud	FL	26.7227	-81.5541
Fort Deposit	AL	31.9863	-86.5664
Fort Dick	CA	41.8695	-124.1672
Fort Dix	NJ	40.0056	-74.6111
Fort Dodge	IA	42.5099	-94.1757
Fort Dodge	KS	37.7304	-99.937
Fort Drum	NY	44.0447	-75.7878
Fort Duchesne	UT	40.2818	-109.8772
Fort Edward	NY	43.2686	-73.5826
Fort Fairfield	ME	46.7671	-67.8319
Fort Fetter	PA	40.4301	-78.4043
Fort Gaines	GA	31.6259	-85.0587
Fort Garland	CO	37.4279	-105.435
Fort Gay	WV	38.1222	-82.5913
Fort Gibson	OK	35.7822	-95.2601
Fort Greely	AK	63.9678	-145.7149
Fort Green	FL	27.6255	-81.9397
Fort Green Springs	FL	27.5876	-81.9402
Fort Hall	ID	43.0145	-112.4579
Fort Hancock	TX	31.2893	-105.8451
Fort Hill	OR	45.067	-123.5605
Fort Hood	TX	31.1369	-97.7849
Fort Hunt	VA	38.7355	-77.0577
Fort Hunter Liggett	CA	35.9923	-121.2349
Fort Indiantown Gap	PA	40.4444	-76.5821
Fort Irwin	CA	35.2477	-116.6834
Fort Jennings	OH	40.9062	-84.2996
Fort Jesup	LA	31.6114	-93.4062
Fort Johnson	NY	42.958	-74.2363
Fort Jones	CA	41.6085	-122.8411
Fort Kent	ME	47.2517	-68.5872
Fort Klamath	OR	42.705	-121.9943
Fort Knox	KY	37.8916	-85.9672
Fort Laramie	WY	42.2131	-104.5174
Fort Lauderdale	FL	26.1412	-80.1467
Fort Lawn	SC	34.7002	-80.8991
Fort Lee	NJ	40.8506	-73.971
Fort Lee	VA	37.2356	-77.3325
Fort Leonard Wood	MO	37.7562	-92.1278
Fort Lewis	WA	47.0955	-122.5674
Fort Loramie	OH	40.3456	-84.3708
Fort Loudon	PA	39.9219	-77.9072
Fort Lupton	CO	40.0828	-104.8055
Fort Madison	IA	40.6208	-91.3495
Fort McDermitt	NV	41.9655	-117.6395
Fort McKinley	OH	39.8026	-84.2461
Fort Meade	FL	27.7659	-81.8055
Fort Meade	MD	39.1057	-76.7433
Fort Mill	SC	35.006	-80.94
Fort Mitchell	KY	39.0455	-84.5562
Fort Mohave	AZ	35.0004	-114.5749
Fort Montgomery	NY	41.3429	-73.9872
Fort Morgan	CO	40.253	-103.7887
Fort Myers	FL	26.6201	-81.8295
Fort Myers Beach	FL	26.4302	-81.914
Fort Myers Shores	FL	26.7139	-81.7438
Fort Oglethorpe	GA	34.9318	-85.246
Fort Payne	AL	34.4573	-85.6894
Fort Peck	MT	48.007	-106.4552
Fort Pierce	FL	27.4261	-80.3425
Fort Pierce North	FL	27.4749	-80.3593
Fort Pierce South	FL	27.4097	-80.3541
Fort Pierre	SD	44.3666	-100.3823
Fort Plain	NY	42.9327	-74.6268
Fort Polk North	LA	31.1004	-93.1745
Fort Polk South	LA	31.0542	-93.2167
Fort Ransom	ND	46.5245	-97.9311
Fort Recovery	OH	40.4123	-84.7763
Fort Riley	KS	39.1063	-96.8125
Fort Ripley	MN	46.1665	-94.365
Fort Ritchie	MD	39.7037	-77.5064
Fort Rucker	AL	31.3426	-85.7161
Fort Salonga	NY	40.9114	-73.2956
Fort Scott	KS	37.828	-94.7041
Fort Seneca	OH	41.2043	-83.1679
Fort Shaw	MT	47.4969	-111.8193
Fort Shawnee	OH	40.6813	-84.1498
Fort Smith	AR	35.3493	-94.3709
Fort Smith	MT	45.3171	-107.9351
Fort Stewart	GA	31.8812	-81.6132
Fort Stockton	TX	30.8926	-102.8842
Fort Sumner	NM	34.4869	-104.2177
Fort Supply	OK	36.5721	-99.5735
Fort Thomas	AZ	33.0304	-109.9613
Fort Thomas	KY	39.0824	-84.4571
Fort Thompson	SD	44.0549	-99.4048
Fort Totten	ND	47.9705	-99.0166
Fort Towson	OK	34.0314	-95.2776
Fort Valley	AZ	35.3227	-111.7398
Fort Valley	GA	32.5511	-83.8799
Fort Walton Beach	FL	30.4249	-86.6218
Fort Washakie	WY	43.0069	-108.9204
Fort Washington	CA	36.8793	-119.7613
Fort Washington	MD	38.7319	-77.0087
Fort Washington	PA	40.1408	-75.1926
Fort Wayne	IN	41.0891	-85.1439
Fort White	FL	29.9222	-82.7126
Fort Wingate	NM	35.4708	-108.5439
Fort Worth	TX	32.782	-97.3486
Fort Wright	KY	39.0458	-84.5361
Fort Yates	ND	46.0866	-100.6301
Fort Yukon	AK	66.5884	-145.2276
Fortescue	MO	40.0519	-95.3176
Fortescue	NJ	39.237	-75.1705
Fortine	MT	48.7701	-114.886
Fortuna	CA	40.5871	-124.1422
Fortuna	MO	38.5677	-92.797
Fortuna	ND	48.9097	-103.7791
Fortuna Foothills	AZ	32.6616	-114.3974
Fortville	IN	39.9248	-85.8463
Forty Fort	PA	41.2801	-75.8732
Forty Mile Colony	MT	45.2828	-107.3568
Foscoe	NC	36.1523	-81.7765
Foss	OK	35.45	-99.1707
Fossil	OR	44.9981	-120.2146
Fosston	MN	47.5851	-95.7527
Foster	CA	37.5648	-122.2508
Foster	IN	40.1416	-87.4687
Foster	MO	38.1667	-94.5083
Foster	NE	42.2747	-97.6651
Foster	OK	34.606	-97.4899
Foster Brook	PA	41.9834	-78.6024
Foster Center	RI	41.79	-71.7316
Fostoria	IA	43.243	-95.1549
Fostoria	MI	43.2531	-83.3618
Fostoria	OH	41.1602	-83.4124
Fostoria	PA	40.6192	-78.3197
Fouke	AR	33.2622	-93.8852
Foundryville	PA	41.0769	-76.235
Fountain	CO	38.689	-104.6806
Fountain	IN	39.9547	-84.9191
Fountain	MI	44.0484	-86.181
Fountain	MN	43.7425	-92.1342
Fountain	NC	35.6721	-77.6317
Fountain	WI	44.1188	-91.6898
Fountain Green	UT	39.6281	-111.6413
Fountain Hill	AR	33.3575	-91.8511
Fountain Hill	PA	40.6028	-75.3961
Fountain Hills	AZ	33.6078	-111.7384
Fountain Inn	SC	34.6966	-82.2021
Fountain Lake	AR	34.6098	-92.9198
Fountain N' Lakes	MO	38.969	-90.8493
Fountain Run	KY	36.726	-85.9562
Fountain Springs	PA	40.7722	-76.3285
Fountain Valley	CA	33.7106	-117.9511
Fountainebleau	FL	25.7723	-80.3462
Fountainhead-Orchard Hills	MD	39.6878	-77.7173
Fountaintown	IN	39.694	-85.782
Four Bears	ND	47.9871	-102.5937
Four Bridges	OH	39.3802	-84.3598
Four Corners	FL	28.3332	-81.6475
Four Corners	MD	39.0233	-77.0102
Four Corners	MT	45.6698	-111.1784
Four Corners	OR	44.9291	-122.9732
Four Corners	TX	29.6703	-95.66
Four Lakes	WA	47.5626	-117.5792
Four Mile Road	AK	64.6045	-149.1152
Four Oaks	NC	35.4456	-78.4176
Four Points	TX	27.7964	-99.4548
Four Square Mile	CO	39.6807	-104.8879
Fourche	AR	34.9931	-92.6189
Fowler	CA	36.6241	-119.6747
Fowler	CO	38.1306	-104.0261
Fowler	IL	40.0088	-91.2578
Fowler	IN	40.6172	-87.3179
Fowler	KS	37.3833	-100.1958
Fowler	MI	43.004	-84.7417
Fowlerton	IN	40.4096	-85.5728
Fowlerton	TX	28.4528	-98.8096
Fowlerville	MI	42.6594	-84.0737
Fowlerville	NY	42.894	-77.8481
Fowlkes	TN	35.972	-89.3879
Fox	AK	64.9749	-147.609
Fox	AR	35.7844	-92.2996
Fox	MT	45.2884	-109.2125
Fox	OK	34.3579	-97.495
Fox Chapel	PA	40.526	-79.8889
Fox Chase	KY	38.045	-85.6906
Fox Chase	PA	40.3948	-75.9634
Fox Crossing	WI	44.2236	-88.4791
Fox Farm-College	WY	41.1106	-104.787
Fox Island	WA	47.2577	-122.6466
Fox Lake	IL	42.4282	-88.1839
Fox Lake	MT	47.6857	-104.6307
Fox Lake	WI	43.5616	-88.9148
Fox Lake Hills	IL	42.4135	-88.126
Fox Park	WY	41.0801	-106.1534
Fox Point	WI	43.1581	-87.9014
Fox River	AK	59.8922	-151.0124
Fox River Grove	IL	42.1955	-88.2148
Foxborough	MA	42.064	-71.2484
Foxburg	PA	41.1415	-79.6778
Foxcliff Estates	IN	39.4794	-86.3937
Foxfield	CO	39.5881	-104.7857
Foxfire	NC	35.1785	-79.563
Foxholm	ND	48.3654	-101.5721
Foxhome	MN	46.2769	-96.3122
Foxworth	MS	31.2386	-89.8828
Foyil	OK	36.4303	-95.5205
Frackville	PA	40.7833	-76.2329
Framingham	MA	42.3079	-71.4362
Francestown	NH	42.9894	-71.8141
Francesville	IN	40.9853	-86.8837
Francis	OK	34.8746	-96.5927
Francis	UT	40.6125	-111.2822
Francis Creek	WI	44.2005	-87.7209
Francisco	IN	38.3327	-87.448
Francisville	KY	39.1067	-84.7277
Franconia	VA	38.7679	-77.1583
Frank	WV	38.5462	-79.808
Frankclay	MO	37.863	-90.6144
Frankenmuth	MI	43.3328	-83.7391
Frankewing	TN	35.1944	-86.8568
Frankford	DE	38.5216	-75.2342
Frankford	MO	39.4924	-91.3202
Frankfort	IL	41.507	-87.871
Frankfort	IN	40.281	-86.5213
Frankfort	KS	39.7041	-96.4178
Frankfort	KY	38.195	-84.8659
Frankfort	MI	44.6368	-86.232
Frankfort	NY	43.0378	-75.0716
Frankfort	OH	39.4063	-83.1832
Frankfort	SD	44.8777	-98.3092
Frankfort Springs	PA	40.481	-80.4428
Frankfort Square	IL	41.5219	-87.8031
Franklin	AL	32.4527	-85.7854
Franklin	AR	36.1727	-91.7697
Franklin	AZ	32.677	-109.0721
Franklin	CA	38.3675	-121.4616
Franklin	GA	33.2798	-85.0986
Franklin	IA	40.6668	-91.5118
Franklin	ID	42.0095	-111.8022
Franklin	IL	39.6205	-90.0477
Franklin	IN	39.4949	-86.0506
Franklin	KS	37.52	-94.6964
Franklin	KY	36.718	-86.5576
Franklin	LA	29.7849	-91.5096
Franklin	MA	42.0849	-71.4106
Franklin	MD	39.4989	-79.0516
Franklin	MI	42.5188	-83.303
Franklin	MN	44.5306	-94.8841
Franklin	MO	39.0113	-92.7549
Franklin	NC	35.1794	-83.3807
Franklin	NE	40.0965	-98.9514
Franklin	NH	43.4539	-71.6699
Franklin	NJ	41.109	-74.5886
Franklin	NY	42.3408	-75.168
Franklin	OH	39.555	-84.2957
Franklin	PA	41.383	-79.8321
Franklin	TN	35.914	-86.8522
Franklin	TX	31.025	-96.4875
Franklin	VA	36.684	-76.9414
Franklin	WI	42.8839	-88.0115
Franklin	WV	38.6453	-79.3333
Franklin Center	NJ	40.5315	-74.5414
Franklin Farm	VA	38.9098	-77.3959
Franklin Forge	PA	40.4711	-78.2321
Franklin Furnace	OH	38.6259	-82.8501
Franklin Grove	IL	41.8413	-89.3
Franklin Lakes	NJ	41.0075	-74.2057
Franklin Park	FL	26.1327	-80.1763
Franklin Park	IL	41.936	-87.8792
Franklin Park	NJ	40.4446	-74.542
Franklin Park	PA	40.5921	-80.0987
Franklin Springs	GA	34.2834	-83.1461
Franklin Square	NY	40.7002	-73.6775
Franklinton	LA	30.8482	-90.1459
Franklinton	NC	36.1011	-78.4551
Franklintown	PA	40.0761	-77.0296
Franklinville	IL	42.2754	-88.5155
Franklinville	NC	35.7413	-79.6912
Franklinville	NJ	39.618	-75.073
Franklinville	NY	42.3347	-78.4548
Franks Field	WI	46.5522	-90.5989
Frankston	TX	32.0573	-95.5045
Frankstown	PA	40.4445	-78.3558
Frankton	IN	40.221	-85.772
Franktown	CO	39.39	-104.7424
Franktown	VA	37.4776	-75.8773
Frannie	WY	44.971	-108.6205
Fraser	CO	39.9233	-105.8053
Fraser	IA	42.1272	-93.9742
Fraser	MI	42.5376	-82.9467
Frazee	MN	46.7288	-95.7039
Frazer	MT	48.0489	-106.0485
Frazer	PA	40.0374	-75.5555
Frazeysburg	OH	40.1191	-82.1177
Frazier Park	CA	34.8142	-118.955
Frederic	WI	45.6527	-92.4626
Frederica	DE	39.008	-75.4666
Frederick	CO	40.1059	-104.9745
Frederick	KS	38.5129	-98.2676
Frederick	MD	39.4341	-77.4145
Frederick	OK	34.35	-98.988
Frederick	SD	45.8319	-98.5067
Fredericksburg	IA	42.9648	-92.1965
Fredericksburg	IN	38.4355	-86.1962
Fredericksburg	OH	40.6772	-81.8698
Fredericksburg	PA	40.4441	-76.4377
Fredericksburg	TX	30.2657	-98.8757
Fredericksburg	VA	38.2993	-77.4867
Frederickson	WA	47.0918	-122.3616
Fredericktown	MO	37.563	-90.3035
Fredericktown	OH	40.4785	-82.5495
Fredericktown	PA	40.0019	-80.0092
Frederika	IA	42.8834	-92.306
Fredonia	AL	32.9836	-85.2923
Fredonia	AZ	36.9616	-112.5164
Fredonia	IA	41.2843	-91.3392
Fredonia	KS	37.5331	-95.8223
Fredonia	KY	37.2078	-88.0617
Fredonia	ND	46.3292	-99.0956
Fredonia	NY	42.4407	-79.3319
Fredonia	PA	41.3219	-80.2581
Fredonia	WI	43.4717	-87.9471
Fredonia (Biscoe)	AR	34.8194	-91.4102
Free Soil	MI	44.1071	-86.211
Free Union	VA	38.1533	-78.5589
Freeborn	MN	43.766	-93.5644
Freeburg	IL	38.4391	-89.9162
Freeburg	MO	38.3161	-91.9223
Freeburg	PA	40.7625	-76.9409
Freeburn	KY	37.562	-82.1514
Freedom	CA	36.9403	-121.7952
Freedom	OK	36.7675	-99.1123
Freedom	PA	40.6851	-80.2536
Freedom	WY	42.9853	-111.0296
Freedom Acres	AZ	34.3199	-111.3052
Freedom Plains	NY	41.6654	-73.7986
Freehold	NJ	40.2602	-74.2759
Freeland	MI	43.5175	-84.1147
Freeland	PA	41.0212	-75.8963
Freeland	WA	48.0282	-122.5499
Freelandville	IN	38.8653	-87.3102
Freeman	MO	38.6253	-94.5078
Freeman	SD	43.3475	-97.4308
Freeman Spur	IL	37.86	-88.9999
Freemansburg	PA	40.628	-75.3399
Freeport	CA	38.4629	-121.5021
Freeport	FL	30.5008	-86.1344
Freeport	IL	42.289	-89.6343
Freeport	ME	43.8571	-70.1026
Freeport	MI	42.7636	-85.3158
Freeport	MN	45.6603	-94.6828
Freeport	NY	40.6509	-73.5846
Freeport	OH	40.211	-81.2687
Freeport	PA	40.6862	-79.6826
Freeport	TX	28.9433	-95.3561
Freer	TX	27.8822	-98.6174
Freetown	IN	38.9791	-86.1301
Freeville	NY	42.5084	-76.3472
Freistatt	MO	37.0213	-93.8976
Fremont	CA	37.4945	-121.9411
Fremont	IA	41.2125	-92.4337
Fremont	IN	41.7276	-84.9389
Fremont	MI	43.4625	-85.9548
Fremont	MO	36.9523	-91.1623
Fremont	NC	35.5437	-77.9751
Fremont	NE	41.4398	-96.487
Fremont	OH	41.353	-83.1156
Fremont	UT	38.4554	-111.615
Fremont	WI	44.2599	-88.8701
Fremont Hills	MO	37.0647	-93.2531
French Camp	CA	37.866	-121.2742
French Camp	MS	33.2923	-89.3993
French Gulch	CA	40.7188	-122.6294
French Island	WI	43.8587	-91.2608
French Lick	IN	38.5456	-86.6191
French Settlement	LA	30.3319	-90.8143
French Valley	CA	33.5995	-117.1065
Frenchburg	KY	37.9534	-83.6229
Frenchtown	MT	47.028	-114.2462
Frenchtown	NJ	40.5305	-75.0528
Frenchtown-Rumbly	MD	38.0744	-75.8533
Frenchville	PA	41.1017	-78.2252
Fresno	CA	36.7827	-119.7934
Fresno	OH	40.3308	-81.7386
Fresno	TX	29.5375	-95.4687
Frewsburg	NY	42.0561	-79.1337
Friant	CA	36.984	-119.7081
Friars Point	MS	34.3666	-90.637
Friday Harbor	WA	48.5339	-123.019
Fridley	MN	45.0842	-93.2601
Friedens	PA	40.0449	-79.0028
Friedensburg	PA	40.6078	-76.2284
Friedenswald	MO	38.0728	-92.76
Friend	NE	40.6505	-97.2838
Friendly	MD	38.7603	-76.967
Friendly	WV	39.5137	-81.0618
Friendship	AR	34.2243	-93.0037
Friendship	MD	38.7358	-76.5878
Friendship	NY	42.2056	-78.1418
Friendship	OH	38.6977	-83.1008
Friendship	OK	34.6978	-99.2287
Friendship	TN	35.9084	-89.2414
Friendship	WI	43.9717	-89.82
Friendship Heights	MD	38.9633	-77.0898
Friendsville	MD	39.6624	-79.4044
Friendsville	PA	41.9179	-76.0477
Friendsville	TN	35.7564	-84.132
Friendswood	TX	29.5077	-95.2006
Frierson	LA	32.2469	-93.6869
Fries	VA	36.7141	-80.975
Friesland	WI	43.5876	-89.0656
Friesville	PA	40.2943	-78.4637
Friona	TX	34.6394	-102.7231
Fripp Island	SC	32.3221	-80.4869
Frisbee	MO	36.3516	-90.0298
Frisco	AL	31.4395	-87.4042
Frisco	CO	39.5785	-106.091
Frisco	NC	35.2479	-75.5987
Frisco	PA	40.8516	-80.2685
Frisco	TX	33.1554	-96.8226
Fritch	TX	35.6431	-101.5964
Fritz Creek	AK	59.7469	-151.2886
Frizzleburg	PA	41.074	-80.4389
Frohna	MO	37.6376	-89.6198
Froid	MT	48.338	-104.4908
Fromberg	MT	45.3935	-108.9014
Front Royal	VA	38.925	-78.1834
Frontenac	KS	37.4588	-94.7008
Frontenac	MN	44.5038	-92.3526
Frontenac	MO	38.6301	-90.419
Frontier	ND	46.8003	-96.8333
Fronton	TX	26.4255	-99.0761
Fronton Ranchettes	TX	26.4253	-99.0269
Frontón	PR	18.3097	-66.5603
Frost	MN	43.5846	-93.9247
Frost	TX	32.0793	-96.8086
Frostburg	MD	39.6505	-78.9268
Frostproof	FL	27.7489	-81.5265
Fruit Cove	FL	30.0968	-81.6211
Fruit Heights	UT	41.0289	-111.9046
Fruit Hill	OH	39.0699	-84.367
Fruita	CO	39.1556	-108.7296
Fruitdale	AL	31.3498	-88.4109
Fruitdale	CA	37.3117	-121.9358
Fruitdale	SD	44.6692	-103.6955
Fruithurst	AL	33.7295	-85.4312
Fruitland	IA	41.3475	-91.1288
Fruitland	ID	44.0191	-116.921
Fruitland	MD	38.3204	-75.6265
Fruitland	NC	35.3978	-82.4213
Fruitland	NM	36.7435	-108.3949
Fruitland Park	FL	28.8496	-81.9369
Fruitport	MI	43.1255	-86.1561
Fruitridge Pocket	CA	38.5326	-121.4558
Fruitvale	CO	39.0933	-108.4788
Fruitvale	TX	32.6842	-95.8037
Fruitville	FL	27.3329	-82.4595
Fryeburg	ME	44.0201	-70.972
Frystown	PA	40.4554	-76.3247
Frytown	IA	41.5719	-91.7321
Fránquez	PR	18.3401	-66.4276
Fuig	PR	17.9863	-66.9171
Fulda	MN	43.8674	-95.6055
Fulford	CO	39.5185	-106.6587
Fuller Acres	CA	35.3023	-118.9143
Fuller Heights	FL	27.9252	-81.9967
Fullerton	CA	33.8857	-117.928
Fullerton	ND	46.1632	-98.4273
Fullerton	NE	41.365	-97.9723
Fullerton	PA	40.6307	-75.4802
Fulshear	TX	29.6924	-95.8866
Fulton	AL	31.791	-87.7442
Fulton	AR	33.6126	-93.8138
Fulton	CA	38.4937	-122.7734
Fulton	IL	41.8652	-90.1587
Fulton	IN	40.9463	-86.2642
Fulton	KS	38.0098	-94.7197
Fulton	KY	36.5145	-88.8824
Fulton	MD	39.1531	-76.9116
Fulton	MI	47.2992	-88.3608
Fulton	MO	38.8551	-91.9508
Fulton	MS	34.2629	-88.4019
Fulton	NY	43.3192	-76.4197
Fulton	OH	40.4631	-82.8285
Fulton	SD	43.7288	-97.8226
Fulton	TX	28.0724	-97.0389
Fulton	WI	42.8053	-89.1259
Fultondale	AL	33.6174	-86.8014
Fultonham	OH	39.8557	-82.1408
Fultonville	NY	42.9462	-74.3698
Fults	IL	38.1644	-90.2128
Funk	NE	40.4631	-99.2508
Funkley	MN	47.7868	-94.4266
Funkstown	MD	39.6067	-77.7051
Funny River	AK	60.4843	-150.7887
Funston	GA	31.1959	-83.8811
Fuquay-Varina	NC	35.5951	-78.7766
Furley	KS	37.8801	-97.2119
Furman	SC	32.6812	-81.1877
Furnace Creek	CA	36.4277	-116.8747
Fussels Corner	FL	28.0576	-81.8607
Fyffe	AL	34.449	-85.9052
G. L. García	PR	18.1259	-66.1026
Gaastra	MI	46.0557	-88.605
Gabbs	NV	38.8628	-117.9321
Gackle	ND	46.6264	-99.1414
Gadsden	AL	34.0066	-86.0161
Gadsden	AZ	32.5564	-114.781
Gadsden	SC	33.8472	-80.7656
Gadsden	TN	35.7768	-88.9861
Gaffney	SC	35.0736	-81.6615
Gage	OK	36.3181	-99.7576
Gages Lake	IL	42.3516	-87.9824
Gagetown	MI	43.6581	-83.2446
Gahanna	OH	40.0367	-82.8799
Gail	TX	32.7673	-101.4558
Gaines	MI	42.8725	-83.9108
Gainesboro	TN	36.3632	-85.6487
Gainesville	AL	32.8149	-88.1608
Gainesville	FL	29.6795	-82.3468
Gainesville	GA	34.2901	-83.8291
Gainesville	MO	36.6063	-92.4246
Gainesville	NY	42.6416	-78.1346
Gainesville	TX	33.6386	-97.1484
Gainesville	VA	38.7932	-77.6422
Gaithersburg	MD	39.1486	-77.1951
Gakona	AK	62.368	-145.3052
Galateo	PR	18.364	-66.2618
Galatia	IL	37.842	-88.6165
Galatia	KS	38.6411	-98.9578
Galax	VA	36.6656	-80.9143
Galena	AK	64.7414	-156.8734
Galena	IL	42.4221	-90.4278
Galena	IN	38.3572	-85.9379
Galena	KS	37.0752	-94.6355
Galena	MD	39.3426	-75.8787
Galena	MO	36.8032	-93.4695
Galena	OH	40.2253	-82.8762
Galena Park	TX	29.7452	-95.2346
Gales Ferry	CT	41.4217	-72.0845
Galesburg	IL	40.9502	-90.3766
Galesburg	KS	37.4722	-95.3564
Galesburg	MI	42.2909	-85.4176
Galesburg	ND	47.2701	-97.4088
Galestown	MD	38.5626	-75.7158
Galesville	MD	38.8408	-76.5544
Galesville	WI	44.0843	-91.3575
Galeton	PA	41.7343	-77.6435
Galeville	NY	43.0867	-76.1878
Galien	MI	41.8015	-86.4996
Galion	OH	40.7382	-82.7813
Galisteo	NM	35.3984	-105.9572
Gallant	AL	34.0013	-86.2302
Gallatin	MO	39.9104	-93.964
Gallatin	TN	36.3815	-86.467
Gallatin	TX	31.8969	-95.1521
Gallatin Gateway	MT	45.5878	-111.1946
Gallatin River Ranch	MT	45.9021	-111.3294
Gallaway	TN	35.3209	-89.6081
Galliano	LA	29.4459	-90.3077
Gallina	NM	36.2349	-106.8279
Gallipolis	OH	38.8201	-82.191
Gallipolis Ferry	WV	38.7745	-82.204
Gallitzin	PA	40.481	-78.5546
Galloway	WV	39.2339	-80.1277
Gallup	NM	35.5138	-108.7437
Galt	CA	38.2685	-121.299
Galt	IA	42.6935	-93.6046
Galt	IL	41.7894	-89.7543
Galt	MO	40.1273	-93.3879
Galva	IA	42.5057	-95.418
Galva	IL	41.1689	-90.0374
Galva	KS	38.3836	-97.5381
Galveston	IN	40.5767	-86.1923
Galveston	TX	29.1863	-94.9658
Galway	NY	43.0185	-74.0318
Gamaliel	AR	36.4519	-92.2369
Gamaliel	KY	36.6403	-85.7935
Gambell	AK	63.7759	-171.7148
Gambier	OH	40.3762	-82.3946
Gambrills	MD	39.0927	-76.651
Game Creek	AK	58.0501	-135.5125
Gamerco	NM	35.57	-108.7641
Gamewell	NC	35.864	-81.5978
Ganado	AZ	35.6919	-109.5557
Ganado	TX	29.0417	-96.511
Gananda	NY	43.1262	-77.3375
Gandy	NE	41.4697	-100.4583
Gandys Beach	NJ	39.2726	-75.2344
Gang Mills	NY	42.1604	-77.1276
Ganister	PA	40.4736	-78.2267
Gann (Brinkhaven)	OH	40.4702	-82.19
Gann Valley	SD	44.0335	-98.9884
Gannett	ID	43.3521	-114.1677
Gans	OK	35.3874	-94.6946
Gantt	AL	31.4107	-86.4835
Gantt	SC	34.7871	-82.4013
Gap	PA	39.9899	-76.0212
Gapland	MD	39.402	-77.6583
Garber	IA	42.7442	-91.2607
Garber	OK	36.4367	-97.581
Garberville	CA	40.1003	-123.7943
Garceno	TX	26.4123	-98.9405
Garciasville	TX	26.3198	-98.6996
Garcon Point	FL	30.4763	-87.0859
Garden	AL	34.0147	-86.7491
Garden	CO	40.3946	-104.6895
Garden	GA	32.0872	-81.1766
Garden	IA	42.2455	-93.3954
Garden	ID	43.6683	-116.2944
Garden	KS	37.975	-100.8509
Garden	MI	42.3244	-83.3412
Garden	MN	44.0478	-94.1707
Garden	MO	38.5621	-94.1952
Garden	NY	40.7258	-73.6454
Garden	SC	33.5918	-79.0065
Garden	SD	44.9593	-97.5804
Garden	TX	31.8728	-101.4884
Garden	UT	41.8743	-111.417
Garden Acres	CA	37.9637	-121.2296
Garden City Park	NY	40.7429	-73.6633
Garden City South	NY	40.7122	-73.6605
Garden Farms	CA	35.4158	-120.614
Garden Grove	CA	33.7788	-117.9605
Garden Grove	FL	28.4717	-82.4345
Garden Grove	IA	40.8267	-93.6069
Garden Home-Whitford	OR	45.4634	-122.7608
Garden Plain	KS	37.6623	-97.6773
Garden Prairie	IL	42.2536	-88.7129
Garden Ridge	TX	29.6365	-98.2925
Garden Valley	ID	44.0834	-115.9585
Garden View	PA	41.2565	-77.0481
Gardena	CA	33.8944	-118.3075
Gardena	ND	48.7012	-100.4981
Gardendale	AL	33.6766	-86.8098
Gardendale	TX	32.0135	-102.3596
Gardere	LA	30.3583	-91.1346
Gardi	GA	31.5418	-81.7995
Gardiner	ME	44.1951	-69.7938
Gardiner	MT	45.0525	-110.7378
Gardiner	NY	41.6795	-74.1479
Gardiner	OR	43.7327	-124.1068
Gardner	CO	37.7889	-105.1645
Gardner	FL	27.363	-81.7863
Gardner	IL	41.1945	-88.3115
Gardner	KS	38.8115	-94.9292
Gardner	MA	42.5842	-71.9887
Gardner	ND	47.1445	-96.9686
Gardners	PA	40.0064	-77.2083
Gardnertown	NY	41.5396	-74.0572
Gardnerville	NV	38.939	-119.7369
Gardnerville Ranchos	NV	38.8957	-119.7492
Garey	CA	34.8858	-120.3137
Garfield	AR	36.4554	-93.9758
Garfield	CO	38.5493	-106.2893
Garfield	GA	32.6492	-82.0973
Garfield	KS	38.0771	-99.2445
Garfield	MN	45.9376	-95.4985
Garfield	NJ	40.8798	-74.1082
Garfield	NM	32.7568	-107.2665
Garfield	TX	30.2033	-97.5614
Garfield	WA	47.0102	-117.1395
Garfield Heights	OH	41.4186	-81.6051
Gargatha	VA	37.7909	-75.5768
Garibaldi	OR	45.5608	-123.9113
Garland	AR	33.361	-93.7142
Garland	KS	37.7305	-94.6244
Garland	NC	34.7859	-78.3949
Garland	NE	40.9446	-96.9853
Garland	TN	35.5878	-89.7531
Garland	TX	32.9098	-96.6303
Garland	UT	41.7363	-112.1629
Garland	WY	44.7777	-108.6542
Garnavillo	IA	42.8667	-91.2362
Garner	AR	35.1425	-91.7792
Garner	IA	43.1	-93.6031
Garner	NC	35.6936	-78.6149
Garner	TX	32.827	-97.9848
Garnet	CA	33.9179	-116.4796
Garnett	KS	38.2859	-95.2412
Garrattsville	NY	42.6524	-75.1691
Garretson	SD	43.7148	-96.5033
Garrett	IL	39.7972	-88.4246
Garrett	IN	41.3526	-85.1238
Garrett	PA	39.8644	-79.0618
Garrett	TX	32.3742	-96.6526
Garrett	WA	46.059	-118.4005
Garrett Park	MD	39.0361	-77.0935
Garretts Mill	MD	39.3533	-77.6889
Garrettsville	OH	41.2844	-81.0919
Garrison	IA	42.145	-92.1442
Garrison	KY	38.6067	-83.1819
Garrison	MD	39.4023	-76.7518
Garrison	MN	46.2987	-93.826
Garrison	MT	46.5402	-112.8168
Garrison	ND	47.6532	-101.4219
Garrison	NE	41.1755	-97.1634
Garrison	TX	31.826	-94.4938
Garrochales	PR	18.4572	-66.5676
Garten	WV	38.0348	-81.0733
Garvin	MN	44.2125	-95.7602
Garvin	OK	33.9572	-94.931
Garwin	IA	42.0935	-92.6791
Garwood	NJ	40.6513	-74.3232
Garwood	TX	29.4415	-96.4134
Gary	IN	41.5907	-87.3471
Gary	MN	47.374	-96.2656
Gary	SD	44.7942	-96.4571
Gary	TX	32.0277	-94.3679
Gary	WV	37.3632	-81.5357
Garysburg	NC	36.4479	-77.5604
Garyville	LA	30.0657	-90.6347
Garza-Salinas II	TX	26.3518	-98.7595
Gas	IN	40.4886	-85.5943
Gas	KS	37.9226	-95.345
Gasburg	VA	36.5576	-77.8729
Gasconade	MO	38.6703	-91.5599
Gascoyne	ND	46.119	-103.0788
Gasport	NY	43.1893	-78.5847
Gasquet	CA	41.8361	-123.976
Gassaway	WV	38.6667	-80.7704
Gassville	AR	36.2849	-92.4868
Gaston	IN	40.314	-85.501
Gaston	NC	36.4952	-77.6464
Gaston	OR	45.4349	-123.1451
Gaston	SC	33.818	-81.0997
Gastonia	NC	35.249	-81.1848
Gastonville	PA	40.2668	-80.0096
Gate	OK	36.8517	-100.0552
Gate	VA	36.6461	-82.5784
Gates	NY	43.1564	-77.6924
Gates	OR	44.756	-122.4201
Gates	TN	35.8405	-89.4081
Gates Mills	OH	41.531	-81.4112
Gatesville	NC	36.4074	-76.7566
Gatesville	TX	31.4387	-97.746
Gateway	AK	61.5669	-149.2227
Gateway	AR	36.4889	-93.9331
Gateway	FL	26.58	-81.7476
Gatewood	WV	38.0046	-81.065
Gatlinburg	TN	35.725	-83.4938
Gattman	MS	33.8848	-88.2366
Gauley Bridge	WV	38.1668	-81.2096
Gause	TX	30.7874	-96.7223
Gautier	MS	30.4062	-88.6593
Gay	GA	33.0958	-84.5794
Gayle Mill	SC	34.7022	-81.2392
Gaylesville	AL	34.2674	-85.5612
Gaylord	KS	39.6463	-98.8473
Gaylord	MI	45.0213	-84.6818
Gaylord	MN	44.5558	-94.2132
Gaylordsville	CT	41.6417	-73.481
Gays	IL	39.4583	-88.4963
Gays Mills	WI	43.3301	-90.8462
Gayville	SD	42.8889	-97.1737
Gazelle	CA	41.5119	-122.5219
Gearhart	OR	46.0317	-123.9185
Geary	OK	35.6371	-98.317
Geddes	SD	43.254	-98.6974
Geeseytown	PA	40.4516	-78.344
Geiger	AL	32.8687	-88.3182
Geistown	PA	40.2936	-78.8726
Gem	KS	39.426	-100.8972
Gem Lake	MN	45.0611	-93.0381
Gene Autry	OK	34.3144	-97.0422
Genesee	CO	39.6879	-105.2712
Genesee	ID	46.5516	-116.9284
Genesee	PA	41.9912	-77.8655
Geneseo	IL	41.4513	-90.1548
Geneseo	KS	38.517	-98.1545
Geneseo	NY	42.799	-77.8095
Geneva	AL	31.0449	-85.8768
Geneva	FL	28.7366	-81.1162
Geneva	GA	32.5782	-84.5531
Geneva	IA	42.6748	-93.1298
Geneva	IL	41.8821	-88.3295
Geneva	IN	40.5967	-84.9573
Geneva	MN	43.8195	-93.2726
Geneva	NE	40.5307	-97.5971
Geneva	NY	42.8635	-76.9827
Geneva	OH	41.8008	-80.9463
Geneva	PA	41.562	-80.226
Geneva	WA	48.7453	-122.403
Geneva-on-the-Lake	OH	41.8553	-80.9513
Genoa	AR	33.3775	-93.8824
Genoa	CO	39.2782	-103.4987
Genoa	IL	42.091	-88.695
Genoa	NE	41.4459	-97.7333
Genoa	NV	39.0256	-119.8309
Genoa	OH	41.521	-83.362
Genoa	WI	42.5065	-88.3193
Genola	MN	45.9655	-94.1128
Genola	UT	40.012	-111.848
Gentry	AR	36.2596	-94.4909
Gentry	MO	40.3326	-94.4233
Gentryville	IN	38.11	-87.034
George	IA	43.3419	-96.0033
George	WA	47.0831	-119.8617
George Mason	VA	38.8315	-77.3024
George West	TX	28.33	-98.1183
Georgetown	AR	35.1267	-91.4539
Georgetown	CA	38.9114	-120.8346
Georgetown	CO	39.7179	-105.6945
Georgetown	CT	41.242	-73.4357
Georgetown	DE	38.6895	-75.3872
Georgetown	GA	31.9827	-81.2303
Georgetown	ID	42.4791	-111.3635
Georgetown	IL	39.9774	-87.6354
Georgetown	IN	38.2988	-85.9631
Georgetown	KY	38.2602	-84.5349
Georgetown	LA	31.7585	-92.3803
Georgetown	MD	39.2216	-76.1918
Georgetown	MN	47.0784	-96.7959
Georgetown	MS	31.8701	-90.1648
Georgetown	OH	38.8683	-83.8993
Georgetown	PA	39.9418	-76.0811
Georgetown	SC	33.3724	-79.2808
Georgetown	TX	30.6681	-97.6987
Georgetown-Quitman County	GA	31.8629	-85.0048
Georgiana	AL	31.6391	-86.7468
Gerald	MO	38.3994	-91.3303
Geraldine	AL	34.3591	-86.0026
Geraldine	MT	47.602	-110.2667
Gerber	CA	40.0614	-122.1482
Gering	NE	41.827	-103.6625
Gerlach	NV	40.6452	-119.3613
German Valley	IL	42.2143	-89.4846
Germania	NJ	39.5144	-74.5908
Germanton	NC	36.2501	-80.239
Germantown	IL	38.5553	-89.5412
Germantown	KY	38.6559	-83.9642
Germantown	MD	39.1743	-77.2638
Germantown	NY	42.1359	-73.888
Germantown	OH	39.6325	-84.3645
Germantown	TN	35.082	-89.7826
Germantown	WI	43.2345	-88.125
Germantown Hills	IL	40.7706	-89.4689
Geronimo	OK	34.4831	-98.3877
Geronimo	TX	29.6728	-97.9686
Geronimo Estates	AZ	34.3691	-111.3618
Gerrard	CO	37.6783	-106.5752
Gerster	MO	37.9551	-93.5768
Gerton	NC	35.4758	-82.3504
Gerty	OK	34.8357	-96.2889
Gervais	OR	45.108	-122.8964
Gettysburg	OH	40.1162	-84.4962
Gettysburg	PA	39.8306	-77.2341
Gettysburg	SD	45.006	-99.9539
Geuda Springs	KS	37.1114	-97.1504
Geyser	MT	47.2633	-110.4927
Geyserville	CA	38.7173	-122.9034
Ghent	KY	38.7325	-85.0637
Ghent	MN	44.5116	-95.8926
Ghent	NY	42.3235	-73.6194
Ghent	WV	37.6185	-81.1062
Gholson	TX	31.7056	-97.238
Gibbon	MN	44.5332	-94.5242
Gibbon	NE	40.7459	-98.8458
Gibbs	MO	40.099	-92.4166
Gibbsboro	NJ	39.8326	-74.9669
Gibbstown	NJ	39.8245	-75.2781
Gibbsville	WI	43.6491	-87.8349
Gibraltar	MI	42.1054	-83.201
Gibraltar	PA	40.2794	-75.8563
Gibsland	LA	32.5402	-93.0553
Gibson	AR	34.9022	-92.2408
Gibson	GA	33.2317	-82.601
Gibson	IA	41.4803	-92.3922
Gibson	IL	40.4668	-88.3792
Gibson	NC	34.7595	-79.6069
Gibson	TN	35.8743	-88.8439
Gibson Flats	MT	47.464	-111.2404
Gibsonburg	OH	41.3872	-83.3222
Gibsonia	PA	40.6322	-79.9683
Gibsonton	FL	27.8276	-82.3793
Gibsonville	NC	36.1022	-79.543
Giddings	TX	30.1837	-96.928
Gideon	MO	36.4444	-89.906
Gideon	OK	35.9972	-95.0279
Gifford	FL	27.6756	-80.4252
Gifford	IL	40.3078	-88.0214
Gifford	SC	32.86	-81.2385
Gig Harbor	WA	47.3384	-122.6008
Gila	NM	32.9413	-108.5705
Gila Bend	AZ	32.9662	-112.7155
Gila Crossing	AZ	33.273	-112.1627
Gila Hot Springs	NM	33.1902	-108.2045
Gilbert	AR	35.991	-92.7162
Gilbert	AZ	33.3103	-111.7431
Gilbert	IA	42.1062	-93.6461
Gilbert	LA	32.0512	-91.6577
Gilbert	MN	47.4908	-92.4583
Gilbert	SC	33.9241	-81.391
Gilbert	WV	37.6149	-81.8704
Gilbert Creek	WV	37.5697	-81.8906
Gilberton	PA	40.7951	-76.2233
Gilbertown	AL	31.8662	-88.3075
Gilberts	IL	42.11	-88.3719
Gilbertsville	KY	37.0248	-88.311
Gilbertsville	NY	42.4693	-75.3226
Gilbertsville	PA	40.323	-75.6086
Gilbertville	IA	42.4183	-92.2141
Gilboa	OH	41.0188	-83.9217
Gilby	ND	48.0835	-97.4677
Gilchrist	OR	43.4785	-121.6939
Gilcrest	CO	40.2842	-104.782
Gildford	MT	48.5737	-110.3071
Gildford Colony	MT	48.8025	-110.2843
Gilead	NE	40.1461	-97.4151
Gilgo	NY	40.6362	-73.3838
Gillespie	IL	39.1254	-89.8173
Gillett	AR	34.1192	-91.3791
Gillett	WI	44.8899	-88.3062
Gillett Grove	IA	43.0163	-95.0368
Gillette	NJ	40.6952	-74.4569
Gillette	WY	44.2726	-105.4989
Gillham	AR	34.1686	-94.313
Gilliam	LA	32.8282	-93.8418
Gilliam	MO	39.2327	-93.0041
Gillis	LA	30.3769	-93.1998
Gillisonville	SC	32.6116	-81.0002
Gillsville	GA	34.3076	-83.6381
Gilman	IA	41.8789	-92.7881
Gilman	IL	40.7605	-88.0009
Gilman	MN	45.7353	-93.9486
Gilman	MO	40.1312	-93.8739
Gilman	MT	47.5093	-112.3578
Gilman	VT	44.414	-71.7123
Gilman	WI	45.1662	-90.8072
Gilmanton	WI	44.4809	-91.6721
Gilmer	TX	32.7323	-94.9458
Gilmer Park	IN	41.6146	-86.2476
Gilmore	AR	35.414	-90.2956
Gilmore	IA	42.7268	-94.4368
Gilmore	MD	39.5833	-78.9511
Gilroy	CA	37.0064	-121.5853
Gilson	IL	40.8627	-90.1991
Gilt Edge	TN	35.5341	-89.8307
Giltner	NE	40.7754	-98.1543
Ginger Blue	MO	36.5899	-94.4596
Girard	GA	33.0339	-81.7155
Girard	IL	39.4466	-89.782
Girard	KS	37.5089	-94.8455
Girard	OH	41.1656	-80.6961
Girard	PA	42.0041	-80.3192
Girard	TX	33.3635	-100.6597
Girardville	PA	40.7924	-76.2829
Girdletree	MD	38.0989	-75.4003
Gisela	AZ	34.1018	-111.288
Glacier	WA	48.8921	-121.9322
Glacier Colony	MT	48.8304	-112.215
Glacier View	AK	61.848	-147.7726
Gladbrook	IA	42.1861	-92.7151
Glade	KS	39.6837	-99.3116
Glade Spring	VA	36.7899	-81.7723
Gladeview	FL	25.8399	-80.2389
Gladeville	TN	36.1157	-86.4315
Gladewater	TX	32.5425	-94.9471
Gladstone	IL	40.8643	-90.9566
Gladstone	MI	45.8505	-87.0262
Gladstone	MO	39.213	-94.559
Gladstone	ND	46.8587	-102.5766
Gladstone	OR	45.3856	-122.5928
Gladwin	MI	43.984	-84.4872
Glandorf	OH	41.0269	-84.0755
Glasco	KS	39.361	-97.837
Glasco	NY	42.046	-73.9467
Glasford	IL	40.5728	-89.8131
Glasgow	DE	39.6015	-75.7473
Glasgow	IL	39.5487	-90.48
Glasgow	KY	37.0048	-85.9259
Glasgow	MO	39.2285	-92.8377
Glasgow	MT	48.199	-106.6321
Glasgow	OR	43.4377	-124.1951
Glasgow	PA	40.6445	-80.5077
Glasgow	VA	37.6318	-79.4582
Glasgow	WV	38.2127	-81.4192
Glassboro	NJ	39.7001	-75.1114
Glassmanor	MD	38.8181	-76.9832
Glassport	PA	40.3258	-79.886
Glastonbury Center	CT	41.7007	-72.5994
Glazier	TX	36.0137	-100.2702
Gleason	TN	36.2174	-88.6107
Gleed	WA	46.6593	-120.6025
Glen	MS	34.8582	-88.4176
Glen	MT	45.4789	-112.692
Glen Acres	NM	32.375	-108.7163
Glen Allan	MS	33.0221	-91.0138
Glen Allen	AL	33.8921	-87.7327
Glen Allen	MO	37.3171	-90.0281
Glen Allen	VA	37.6659	-77.4843
Glen Alpine	NC	35.7307	-81.7826
Glen Arbor	MI	44.8943	-85.9891
Glen Aubrey	NY	42.2623	-76.0003
Glen Burnie	MD	39.1563	-76.607
Glen Campbell	PA	40.8197	-78.8296
Glen Carbon	IL	38.7582	-89.9831
Glen Cove	NY	40.8848	-73.6448
Glen Dale	WV	39.9464	-80.7554
Glen Echo	MD	38.9682	-77.1411
Glen Echo Park	MO	38.7009	-90.2964
Glen Elder	KS	39.5002	-98.3065
Glen Ellen	CA	38.3553	-122.5433
Glen Ellyn	IL	41.8667	-88.0627
Glen Ferris	WV	38.155	-81.2211
Glen Flora	WI	45.497	-90.8935
Glen Fork	WV	37.7013	-81.5383
Glen Gardner	NJ	40.7004	-74.9395
Glen Haven	WI	42.8357	-91.0608
Glen Head	NY	40.8449	-73.618
Glen Hope	PA	40.8034	-78.4921
Glen Jean	WV	37.9271	-81.153
Glen Lyn	VA	37.3727	-80.8589
Glen Lyon	PA	41.1774	-76.0865
Glen Osborne	PA	40.5298	-80.1671
Glen Park	NY	44.0031	-75.9584
Glen Raven	NC	36.1241	-79.4673
Glen Richey	PA	40.9495	-78.4714
Glen Ridge	FL	26.6721	-80.0767
Glen Ridge	NJ	40.8048	-74.2046
Glen Rock	NJ	40.9595	-74.1252
Glen Rock	PA	39.7935	-76.7307
Glen Rose	TX	32.2468	-97.7481
Glen St. Mary	FL	30.2752	-82.1603
Glen Ullin	ND	46.8117	-101.8335
Glen White	WV	37.73	-81.2797
Glen Wilton	VA	37.756	-79.8218
Glenaire	MO	39.2197	-94.4515
Glenarden	MD	38.9293	-76.8577
Glenbeulah	WI	43.7984	-88.0468
Glenbrook	NV	39.1001	-119.9273
Glenburn	ND	48.5135	-101.2209
Glenburn	PA	41.5164	-75.7243
Glencoe	AL	33.9483	-85.9336
Glencoe	CA	38.353	-120.5733
Glencoe	FL	29.0157	-80.97
Glencoe	IL	42.1345	-87.7632
Glencoe	KY	38.725	-84.8233
Glencoe	LA	29.8112	-91.6704
Glencoe	MN	44.7696	-94.151
Glencoe	OH	40.0132	-80.8829
Glencoe	OK	36.2341	-96.9329
Glendale	AZ	33.5331	-112.1899
Glendale	CA	34.1814	-118.2458
Glendale	CO	40.0869	-105.3715
Glendale	MO	38.5935	-90.3826
Glendale	MS	31.368	-89.3086
Glendale	OH	39.2707	-84.4585
Glendale	OR	42.7381	-123.4294
Glendale	PA	40.3979	-80.0932
Glendale	SC	34.9451	-81.8364
Glendale	UT	37.3342	-112.6035
Glendale	WI	43.1261	-87.9272
Glendale Colony	MT	48.8409	-112.5442
Glendale Colony	SD	44.798	-98.2869
Glendale Heights	IL	41.9189	-88.0781
Glendive	MT	47.1065	-104.7109
Glendo	WY	42.5049	-105.025
Glendon	PA	40.6576	-75.24
Glendora	CA	34.145	-117.8478
Glendora	MS	33.8276	-90.2927
Glendora	NJ	39.8409	-75.0672
Gleneagle	CO	39.0399	-104.8254
Glenfield	ND	47.4551	-98.5662
Glenfield	PA	40.5224	-80.1406
Glenford	OH	39.8862	-82.3197
Glenham	SD	45.533	-100.2711
Glenmont	MD	39.0704	-77.0466
Glenmont	OH	40.5191	-82.0925
Glenmoor	OH	40.6638	-80.6133
Glenmoore	PA	40.0861	-75.789
Glenmora	LA	30.9733	-92.5824
Glenn	GA	33.1477	-85.214
Glenn Dale	MD	38.9844	-76.8003
Glenn Heights	TX	32.5513	-96.8544
Glenn Springs	SC	34.812	-81.8505
Glennallen	AK	62.1533	-145.8408
Glenns Ferry	ID	42.9499	-115.3082
Glennville	CA	35.7242	-118.7152
Glennville	GA	31.9388	-81.9324
Glenolden	PA	39.8996	-75.292
Glenpool	OK	35.9495	-96.0068
Glenrock	WY	42.8565	-105.8624
Glens Falls	NY	43.3112	-73.6453
Glens Falls North	NY	43.3348	-73.6838
Glenshaw	PA	40.5391	-79.9735
Glenside	PA	40.1032	-75.1519
Glenvar	VA	37.2762	-80.1264
Glenvar Heights	FL	25.7094	-80.3159
Glenview	IL	42.0852	-87.8274
Glenview	KY	38.3016	-85.6521
Glenview Hills	KY	38.2952	-85.6383
Glenview Manor	KY	38.2907	-85.6332
Glenvil	NE	40.5027	-98.2545
Glenville	CT	41.0352	-73.6642
Glenville	MN	43.5742	-93.2811
Glenville	NC	35.1692	-83.1204
Glenville	WV	38.9402	-80.8333
Glenwillow	OH	41.3595	-81.4718
Glenwood	AL	31.6713	-86.1737
Glenwood	AR	34.3283	-93.5273
Glenwood	GA	32.1803	-82.6708
Glenwood	IA	41.0447	-95.7406
Glenwood	IL	41.541	-87.6118
Glenwood	IN	39.6256	-85.3024
Glenwood	MN	45.6647	-95.3873
Glenwood	MO	40.523	-92.5759
Glenwood	NC	35.6158	-81.9828
Glenwood	NE	40.7555	-99.081
Glenwood	NM	33.3176	-108.8752
Glenwood	UT	38.7624	-111.9876
Glenwood	WA	46.0228	-121.2926
Glenwood	WI	45.0521	-92.1658
Glenwood Landing	NY	40.8295	-73.6377
Glenwood Springs	CO	39.5471	-107.3426
Glezen	IN	38.4173	-87.31
Glidden	IA	42.0578	-94.7266
Glidden	TX	29.6973	-96.5875
Glidden	WI	46.1347	-90.5721
Glide	OR	43.2919	-123.0736
Globe	AZ	33.3936	-110.7411
Gloria Glens Park	OH	41.0583	-81.9014
Glorieta	NM	35.584	-105.7629
Gloster	LA	32.1904	-93.8047
Gloster	MS	31.1951	-91.0177
Gloucester	MA	42.6288	-70.6859
Gloucester	NC	34.7321	-76.5386
Gloucester	NJ	39.8917	-75.1167
Gloucester Courthouse	VA	37.4035	-76.5235
Gloucester Point	VA	37.2703	-76.4974
Glouster	OH	39.5023	-82.0841
Glover	VT	44.7071	-72.1993
Gloversville	NY	43.0492	-74.3458
Gloverville	SC	33.5268	-81.8131
Gluckstadt	MS	32.5284	-90.103
Glyndon	MN	46.871	-96.5784
Gnadenhutten	OH	40.3599	-81.4264
Gobles	MI	42.3617	-85.8774
Goddard	KS	37.6718	-97.5597
Godfrey	GA	33.4459	-83.5006
Godfrey	IL	38.9529	-90.2225
Godley	IL	41.2444	-88.2426
Godley	TX	32.4589	-97.5329
Godwin	NC	35.2171	-78.6843
Goehner	NE	40.8327	-97.2196
Goessel	KS	38.2471	-97.3457
Goff	KS	39.6641	-95.9318
Goffstown	NH	43.0227	-71.5982
Golconda	IL	37.3621	-88.4867
Golconda	NV	40.9521	-117.4997
Gold Bar	WA	47.8563	-121.692
Gold Beach	OR	42.4133	-124.4222
Gold Canyon	AZ	33.3639	-111.423
Gold Hill	CO	40.0597	-105.4189
Gold Hill	NC	35.5186	-80.3475
Gold Hill	OR	42.4358	-123.0526
Gold Key Lake	PA	41.3143	-74.9435
Gold Mountain	CA	39.7613	-120.5191
Gold River	CA	38.6269	-121.2492
Goldcreek	MT	46.5838	-112.9284
Golden	CO	39.7425	-105.2106
Golden	IL	40.1103	-91.0192
Golden	MO	36.5371	-93.6604
Golden	MS	34.4866	-88.1863
Golden	NM	35.2637	-106.223
Golden	OK	34.0307	-94.903
Golden Acres	NM	35.2112	-107.9183
Golden Beach	FL	25.9633	-80.1221
Golden Beach	MD	38.4897	-76.7007
Golden Gate	FL	26.1836	-81.7037
Golden Gate	IL	38.3589	-88.2047
Golden Glades	FL	25.913	-80.2007
Golden Grove	SC	34.7187	-82.4292
Golden Hills	CA	35.1364	-118.4976
Golden Meadow	LA	29.387	-90.275
Golden Shores	AZ	34.7819	-114.4777
Golden Triangle	NJ	39.9286	-75.0388
Golden Valley	AZ	35.2061	-114.2328
Golden Valley	MN	44.9902	-93.3587
Golden Valley	ND	47.2903	-102.0653
Golden Valley	NV	39.6178	-119.8231
Golden Valley Colony	MT	46.2592	-109.2734
Golden View Colony	SD	43.6954	-97.4436
Golden's Bridge	NY	41.2902	-73.6704
Goldendale	WA	45.8191	-120.8234
Goldenrod	FL	28.6119	-81.2912
Goldfield	CO	38.7176	-105.1253
Goldfield	IA	42.7356	-93.9179
Goldfield	NV	37.7122	-117.2379
Goldonna	LA	32.0112	-92.93
Goldsboro	MD	39.03	-75.781
Goldsboro	NC	35.3782	-77.9719
Goldsboro	PA	40.1557	-76.7533
Goldsby	OK	35.1239	-97.4866
Goldsmith	IN	40.2907	-86.1507
Goldsmith	TX	31.9833	-102.6164
Goldston	NC	35.5934	-79.326
Goldstream	AK	64.9422	-148.0273
Goldthwaite	TX	31.4508	-98.5735
Goldville	AL	33.0849	-85.778
Goleta	CA	34.4354	-119.8589
Golf	FL	26.5029	-80.1058
Golf	IL	42.0585	-87.7849
Golf Manor	OH	39.1878	-84.447
Goliad	TX	28.6711	-97.3926
Golinda	TX	31.3679	-97.0711
Golovin	AK	64.5639	-162.9989
Goltry	OK	36.5319	-98.151
Golva	ND	46.7346	-103.9823
Gomer	OH	40.8454	-84.1828
Gonvick	MN	47.7391	-95.5125
Gonzales	CA	36.506	-121.4429
Gonzales	LA	30.2127	-90.9224
Gonzales	TX	29.5125	-97.4472
Gonzalez	FL	30.5887	-87.2863
Goochland	VA	37.6971	-77.8937
Good Hope	AL	34.1107	-86.8671
Good Hope	CA	33.7706	-117.2772
Good Hope	GA	33.7901	-83.6174
Good Hope	IL	40.5574	-90.6753
Good Hope	OH	39.4467	-83.3594
Good Pine	LA	31.6935	-92.1629
Good Thunder	MN	44.0067	-94.0703
Goodell	IA	42.9238	-93.6141
Goodenow	IL	41.3922	-87.6397
Goodfield	IL	40.6306	-89.2581
Goodhue	MN	44.3994	-92.6255
Gooding	ID	42.937	-114.7132
Goodland	FL	25.9253	-81.6476
Goodland	IN	40.7637	-87.2952
Goodland	KS	39.3485	-101.7138
Goodland	MN	47.1636	-93.1376
Goodlettsville	TN	36.333	-86.7042
Goodlow	TX	32.1084	-96.2156
Goodman	MO	36.7388	-94.4092
Goodman	MS	32.9682	-89.9127
Goodman	WI	45.6194	-88.3514
Goodmanville	CA	35.429	-118.9437
Goodnews Bay	AK	59.1272	-161.5753
Goodrich	MI	42.9109	-83.5173
Goodrich	ND	47.4762	-100.1248
Goodrich	TX	30.6093	-94.9466
Goodridge	MN	48.1442	-95.804
Goodsprings	NV	35.8319	-115.4353
Goodview	MN	44.0688	-91.7146
Goodville	PA	40.1269	-76.0027
Goodwater	AL	33.0607	-86.0525
Goodwell	OK	36.5948	-101.622
Goodwin	AR	34.9407	-91.0036
Goodwin	SD	44.8775	-96.8497
Goodyear	AZ	33.254	-112.3665
Goodyears Bar	CA	39.5524	-120.8931
Goofy Ridge	IL	40.3949	-89.9407
Goose Creek	KY	38.2934	-85.5896
Goose Creek	SC	32.9943	-80.0066
Goose Creek	VA	39.0431	-77.5254
Goose Creek Lake	MO	37.9803	-90.3317
Goose Lake	IA	41.9676	-90.3818
Gopher Flats	OR	45.6659	-118.7225
Gordo	AL	33.3223	-87.9037
Gordon	AL	31.1436	-85.0925
Gordon	GA	32.8862	-83.3336
Gordon	NE	42.8064	-102.204
Gordon	OH	39.9303	-84.5091
Gordon	PA	40.7501	-76.3399
Gordon	TX	32.5455	-98.3672
Gordon	WI	46.24	-91.7995
Gordon Heights	NY	40.8636	-72.9621
Gordonsville	TN	36.1861	-85.9315
Gordonsville	VA	38.1356	-78.1874
Gordonville	AL	32.1592	-86.7042
Gordonville	MO	37.3086	-89.6739
Gordonville	PA	40.0211	-76.1365
Gore	OK	35.5429	-95.1128
Gore	VA	39.2628	-78.3282
Goree	TX	33.468	-99.5236
Goreville	IL	37.5551	-88.9735
Gorham	IL	37.7179	-89.4779
Gorham	KS	38.8807	-99.0237
Gorham	ME	43.6932	-70.435
Gorham	NH	44.3934	-71.1985
Gorham	NY	42.8003	-77.1358
Gorman	MD	39.2927	-79.3528
Gorman	NC	36.0418	-78.8069
Gorman	TX	32.2135	-98.6721
Gorst	WA	47.5245	-122.7043
Goshen	AL	31.72	-86.1232
Goshen	AR	36.1025	-94.0016
Goshen	CA	36.3493	-119.4206
Goshen	IN	41.5739	-85.83
Goshen	KY	38.4034	-85.5837
Goshen	NJ	39.1481	-74.8461
Goshen	NY	41.4016	-74.3269
Goshen	OH	39.2285	-84.1507
Goshen	UT	39.9511	-111.9008
Goshen	VA	37.99	-79.5078
Gosnell	AR	35.9649	-89.9686
Gosport	IN	39.3507	-86.6665
Goss	MO	39.5146	-91.9447
Gotebo	OK	35.0712	-98.8743
Gotha	FL	28.531	-81.5166
Gotham	WI	43.2225	-90.297
Gothenburg	NE	40.9247	-100.1539
Gough	GA	33.0841	-82.2313
Gouglersville	PA	40.2704	-76.0188
Gould	AR	33.9872	-91.564
Gould	OK	34.6691	-99.7736
Goulding	FL	30.4399	-87.2295
Goulds	FL	25.5612	-80.3881
Gouldsboro	PA	41.2457	-75.4417
Gouldtown	NJ	39.4152	-75.1912
Gouverneur	NY	44.3366	-75.466
Govan	SC	33.2228	-81.1748
Gove	KS	38.9595	-100.4871
Government Camp	OR	45.3022	-121.7526
Governors	NC	35.853	-79.0255
Governors Club	NC	35.8422	-79.0475
Gowanda	NY	42.4604	-78.9345
Gowen	OK	34.8833	-95.4724
Gower	MO	39.6132	-94.5948
Gowrie	IA	42.2779	-94.2897
Graball	TN	36.4837	-86.4395
Grabill	IN	41.2095	-84.9682
Grace	ID	42.5752	-111.7298
Grace	MS	32.9914	-90.9569
Grace	ND	47.5513	-98.8039
Graceham	MD	39.6174	-77.387
Gracemont	OK	35.1879	-98.2591
Graceton	PA	40.5071	-79.1687
Graceville	FL	30.9603	-85.5128
Graceville	MN	45.5687	-96.4372
Graceville Colony	SD	43.9289	-97.284
Gracey	KY	36.8794	-87.6637
Grady	AR	34.0725	-91.6976
Grady	NM	34.822	-103.3153
Graeagle	CA	39.7525	-120.6454
Graettinger	IA	43.237	-94.7505
Graf	IA	42.4939	-90.8732
Graford	TX	32.9374	-98.2475
Grafton	IA	43.3307	-93.0687
Grafton	IL	38.9765	-90.4257
Grafton	ND	48.4139	-97.4062
Grafton	NE	40.6298	-97.7146
Grafton	OH	41.2841	-82.03
Grafton	VT	43.1707	-72.6085
Grafton	WI	43.3207	-87.9476
Grafton	WV	39.3406	-80.0161
Graham	AL	33.4552	-85.3231
Graham	GA	31.8249	-82.4976
Graham	MO	40.2013	-95.0404
Graham	NC	36.0564	-79.3894
Graham	TX	33.1009	-98.5778
Graham	WA	47.0343	-122.2769
Grahamsville	NY	41.8528	-74.5523
Grahamtown	MD	39.6449	-78.9223
Grain Valley	MO	39.015	-94.2164
Grainfield	KS	39.1143	-100.4684
Graingers	NC	35.3163	-77.5066
Grainola	OK	36.9379	-96.6488
Grambling	LA	32.5263	-92.708
Gramercy	LA	30.0619	-90.6936
Gramling	SC	35.0775	-82.1346
Grammer	IN	39.1526	-85.7259
Grampian	PA	40.9644	-78.6117
Granada	CO	38.063	-102.3116
Granada	MN	43.693	-94.3495
Granbury	TX	32.4328	-97.7751
Granby	CO	40.0648	-105.9194
Granby	MA	42.266	-72.5289
Granby	MO	36.9196	-94.2629
Grand Bay	AL	30.4721	-88.3444
Grand Beach	MI	41.7746	-86.7884
Grand Blanc	MI	42.9325	-83.6205
Grand Cane	LA	32.0839	-93.8089
Grand Canyon	AZ	36.0595	-112.1579
Grand Canyon West	AZ	36.0044	-113.8041
Grand Coteau	LA	30.4202	-92.0438
Grand Coulee	WA	47.9391	-119.0021
Grand Detour	IL	41.9012	-89.4131
Grand Falls Plaza	MO	37.0362	-94.5393
Grand Forks	ND	47.9196	-97.0873
Grand Forks AFB	ND	47.9557	-97.3913
Grand Haven	MI	43.055	-86.2193
Grand Island	NE	40.9214	-98.3586
Grand Isle	LA	29.2129	-90.0291
Grand Isle	ME	47.3074	-68.1587
Grand Junction	CO	39.0891	-108.5675
Grand Junction	IA	42.033	-94.237
Grand Junction	TN	35.05	-89.1889
Grand Lake	CO	40.2559	-105.8289
Grand Lake Towne	OK	36.5056	-95.0278
Grand Ledge	MI	42.7529	-84.7449
Grand Marais	MI	46.6757	-85.9664
Grand Marais	MN	47.7586	-90.3443
Grand Marsh	WI	43.8852	-89.7072
Grand Meadow	MN	43.7062	-92.5702
Grand Mound	IA	41.8237	-90.6507
Grand Mound	WA	46.8003	-123.0109
Grand Pass	MO	39.2049	-93.4426
Grand Point	LA	30.0472	-90.7501
Grand Prairie	TX	32.6861	-97.0208
Grand Rapids	MI	42.9612	-85.6556
Grand Rapids	MN	47.2385	-93.5326
Grand Rapids	OH	41.4011	-83.8664
Grand Ridge	FL	30.7041	-85.0226
Grand Ridge	IL	41.2361	-88.831
Grand River	IA	40.819	-93.9631
Grand River	OH	41.7439	-81.2863
Grand Rivers	KY	37.0047	-88.2318
Grand Ronde	OR	45.0738	-123.621
Grand Saline	TX	32.6781	-95.7116
Grand Terrace	CA	34.0311	-117.3131
Grand Tower	IL	37.6417	-89.5067
Grand View	ID	42.9851	-116.0937
Grand View	WI	46.368	-91.1034
Grand View Estates	CO	39.543	-104.8226
Grand View-on-Hudson	NY	41.0629	-73.9209
Grandfalls	TX	31.3405	-102.8545
Grandfather	NC	36.093	-81.8538
Grandfield	OK	34.2307	-98.6873
Grandin	MO	36.8309	-90.8213
Grandin	ND	47.2367	-97.0032
Grandview	IA	41.2771	-91.1881
Grandview	IL	39.8175	-89.618
Grandview	IN	37.936	-86.9834
Grandview	MO	38.8814	-94.5227
Grandview	OH	39.1952	-84.7212
Grandview	OK	35.9648	-94.9987
Grandview	TX	32.2684	-97.1789
Grandview	WA	46.2443	-119.909
Grandview Heights	OH	39.9793	-83.0401
Grandview Lake	IN	39.1516	-86.0396
Grandview Plaza	KS	39.0328	-96.7928
Grandville	MI	42.9005	-85.7521
Grandwood Park	IL	42.3921	-87.9892
Grandy	NC	36.2352	-75.8798
Grandyle	NY	42.9885	-78.9546
Granger	IA	41.7617	-93.8236
Granger	IN	41.7377	-86.1344
Granger	MO	40.467	-91.9735
Granger	TX	30.7183	-97.4411
Granger	WA	46.3453	-120.1927
Granger	WY	41.5979	-109.9652
Grangerland	TX	30.2539	-95.3301
Grangeville	CA	36.3439	-119.7075
Grangeville	ID	45.9258	-116.1219
Granite	IL	38.7293	-90.1255
Granite	OK	34.9512	-99.3684
Granite	OR	44.8103	-118.4192
Granite	UT	40.5757	-111.7913
Granite Bay	CA	38.7604	-121.1682
Granite Falls	MN	44.8073	-95.5423
Granite Falls	NC	35.7972	-81.4244
Granite Falls	WA	48.0896	-121.9692
Granite Hills	CA	32.8033	-116.9056
Granite Quarry	NC	35.6131	-80.4487
Granite Shoals	TX	30.5888	-98.3673
Graniteville	CA	39.4444	-120.736
Graniteville	SC	33.5647	-81.8092
Graniteville	VT	44.1458	-72.4814
Granjeno	TX	26.1371	-98.3034
Grannis	AR	34.2402	-94.322
Grano	ND	48.6153	-101.5892
Grant	AL	34.5182	-86.2604
Grant	IA	41.1433	-94.9842
Grant	MI	43.334	-85.8099
Grant	MN	45.0821	-92.9109
Grant	MO	40.4858	-94.4135
Grant	MT	45.0096	-113.0675
Grant	NE	40.8446	-101.7255
Grant	OK	33.9365	-95.5179
Grant	WV	39.5608	-80.1779
Grant Park	IL	41.2427	-87.6358
Grant-Valkaria	FL	27.9343	-80.5659
Grantfork	IL	38.8264	-89.6666
Grantley	PA	39.9401	-76.731
Granton	WI	44.5883	-90.4604
Grants	NM	35.1542	-107.8323
Grants Pass	OR	42.4323	-123.3318
Grantsboro	NC	35.1449	-76.8447
Grantsburg	IN	38.2913	-86.4705
Grantsburg	WI	45.7838	-92.6773
Grantsville	MD	39.6969	-79.1528
Grantsville	UT	40.6113	-112.4691
Grantsville	WV	38.9207	-81.0932
Grantville	GA	33.2371	-84.8301
Grantville	KS	39.0806	-95.5612
Grantwood	MO	38.5511	-90.354
Granville	IA	42.9853	-95.875
Granville	IL	41.2658	-89.2305
Granville	ND	48.2666	-100.8447
Granville	NY	43.4134	-73.2645
Granville	OH	40.0568	-82.5041
Granville	PA	40.5541	-77.6152
Granville	WV	39.6488	-79.9992
Granville South	OH	40.0515	-82.5452
Grape Creek	TX	31.5817	-100.5474
Grapeland	TX	31.494	-95.4775
Grapeview	WA	47.3298	-122.8295
Grapeville	PA	40.3253	-79.606
Grapevine	TX	32.935	-97.0759
Grasonville	MD	38.9575	-76.1978
Grass Lake	MI	42.2508	-84.2062
Grass Ranch Colony	SD	43.65	-98.8836
Grass Range	MT	47.0261	-108.8031
Grass Valley	CA	39.2203	-121.0527
Grass Valley	NV	40.7971	-117.7603
Grass Valley	OR	45.3591	-120.7842
Grassflat	PA	41.0079	-78.1087
Grassland Colony	SD	45.6682	-98.7965
Grasston	MN	45.7974	-93.155
Gratiot	OH	39.9515	-82.2168
Gratiot	WI	42.5798	-90.0238
Gratis	OH	39.6483	-84.5287
Graton	CA	38.4375	-122.866
Gratton	VA	37.1347	-81.4268
Gratz	KY	38.4734	-84.9464
Gratz	PA	40.6073	-76.7157
Gravette	AR	36.4283	-94.3685
Gravity	IA	40.7635	-94.7444
Gravois Mills	MO	38.2995	-92.825
Grawn	MI	44.661	-85.6883
Gray	GA	33.002	-83.5409
Gray	IA	41.8417	-94.9859
Gray	LA	29.678	-90.7831
Gray	ME	43.8864	-70.3241
Gray	PA	40.133	-79.0924
Gray	TN	36.4211	-82.4765
Gray Court	SC	34.6083	-82.1151
Gray Summit	MO	38.4949	-90.8154
Grayford	IN	38.9634	-85.5779
Grayhawk	MO	37.9269	-90.242
Grayland	WA	46.8416	-124.0912
Grayling	AK	62.8961	-160.113
Grayling	MI	44.658	-84.7111
Graymoor-Devondale	KY	38.2732	-85.6166
Grayridge	MO	36.8247	-89.7819
Grays Prairie	TX	32.4734	-96.3502
Grays River	WA	46.3679	-123.5813
Grayslake	IL	42.3408	-88.0336
Grayson	CA	37.5646	-121.18
Grayson	GA	33.8908	-83.9581
Grayson	KY	38.3339	-82.9358
Grayson	LA	32.0492	-92.1116
Grayson	MO	39.5343	-94.5618
Grayson	OK	35.5054	-95.8716
Grayson Valley	AL	33.6466	-86.6419
Graysville	AL	33.6338	-86.9414
Graysville	IN	39.118	-87.5557
Graysville	OH	39.6633	-81.1746
Graysville	TN	35.4493	-85.0764
Grayville	IL	38.2551	-87.9969
Grazierville	PA	40.6575	-78.2713
Greasewood	AZ	35.5286	-109.8609
Greasy	OK	35.6819	-94.7025
Great Barrington	MA	42.194	-73.3615
Great Bend	KS	38.3598	-98.7995
Great Bend	ND	46.1546	-96.801
Great Bend	NY	44.0168	-75.7002
Great Bend	PA	41.973	-75.7452
Great Cacapon	WV	39.6143	-78.2857
Great Falls	MT	47.5025	-111.3
Great Falls	SC	34.5721	-80.9053
Great Falls	VA	39.0124	-77.3019
Great Falls Crossing	VA	38.9812	-77.3244
Great Meadows	NJ	40.8758	-74.8966
Great Neck	NY	40.8024	-73.7331
Great Neck Estates	NY	40.7865	-73.7402
Great Neck Gardens	NY	40.797	-73.7225
Great Neck Plaza	NY	40.7869	-73.7262
Great Notch	NJ	40.8715	-74.2086
Great River	NY	40.7135	-73.176
Greece	NY	43.2095	-77.7026
Greeley	CO	40.414	-104.771
Greeley	IA	42.5849	-91.3417
Greeley	KS	38.3674	-95.1263
Greeley Center	NE	41.5484	-98.5305
Greeley County unified	KS	38.4804	-101.806
Greeley Hill	CA	37.757	-120.1308
Greeleyville	SC	33.5802	-79.99
Green	KS	39.4301	-96.9999
Green	MO	40.2648	-92.9615
Green	NJ	40.7372	-74.4483
Green	OH	40.9538	-81.472
Green	OR	43.1514	-123.3874
Green Acres	CA	33.735	-117.0782
Green Acres	ND	48.8381	-99.6901
Green Bank	WV	38.4267	-79.8344
Green Bay	WI	44.5215	-87.9866
Green Bluff	WA	47.8184	-117.2748
Green Camp	OH	40.532	-83.2076
Green Castle	MO	40.2586	-92.8759
Green Cove Springs	FL	29.9853	-81.681
Green Forest	AR	36.3347	-93.431
Green Grass	SD	45.1566	-101.287
Green Harbor	MA	42.066	-70.6487
Green Hill	IN	40.4136	-87.1118
Green Hill	TN	36.2321	-86.5732
Green Hills	PA	40.1154	-80.3054
Green Island	NY	42.7479	-73.6925
Green Isle	MN	44.6829	-94.0041
Green Knoll	NJ	40.6047	-74.6145
Green Lake	WI	43.8428	-88.9558
Green Lane	PA	40.3366	-75.4718
Green Level	NC	36.1228	-79.345
Green Meadows	OH	39.8672	-83.9453
Green Meadows	OR	45.613	-118.8
Green Mountain	IA	42.1019	-92.8196
Green Mountain Falls	CO	38.935	-105.0197
Green Oaks	IL	42.3	-87.911
Green Park	MO	38.5232	-90.3378
Green Ridge	MO	38.6213	-93.4099
Green River	UT	38.9935	-110.1734
Green River	WY	41.5129	-109.4708
Green Sea	SC	34.1288	-78.972
Green Spring	KY	38.3167	-85.6146
Green Spring	WV	39.5216	-78.6354
Green Springs	OH	41.2573	-83.0536
Green Tree	PA	40.4171	-80.0543
Green Valley	AZ	31.8408	-111.0045
Green Valley	CA	34.6174	-118.405
Green Valley	IL	40.4072	-89.6442
Green Valley	MD	39.3418	-77.2403
Green Valley	SD	44.039	-103.1116
Green Valley	WI	44.7969	-88.2682
Green Valley Farms	TX	26.1207	-97.5648
Greenacres	CA	35.3832	-119.1184
Greenacres	FL	26.627	-80.1376
Greenback	TN	35.6474	-84.1682
Greenbackville	VA	38.01	-75.3854
Greenbelt	MD	38.9947	-76.8854
Greenbriar	FL	28.0113	-82.7527
Greenbriar	VA	38.8716	-77.3991
Greenbrier	AR	35.2288	-92.3836
Greenbrier	TN	36.4216	-86.7902
Greenbush	MN	48.7011	-96.1836
Greenbush	VA	37.7398	-75.6797
Greenbush	WI	43.7781	-88.0941
Greencastle	IN	39.6418	-86.8463
Greencastle	PA	39.7907	-77.7267
Greendale	IN	39.1477	-84.8299
Greendale	MO	38.6938	-90.3125
Greendale	WI	42.94	-88.0009
Greene	IA	42.8965	-92.8035
Greene	ME	44.1898	-70.1451
Greene	NY	42.3301	-75.7677
Greene	RI	41.7047	-71.7281
Greenehaven	AZ	36.996	-111.5566
Greenevers	NC	34.8271	-77.9251
Greeneville	TN	36.168	-82.8197
Greenfield	CA	36.324	-121.2437
Greenfield	IA	41.3058	-94.4593
Greenfield	IL	39.3445	-90.2082
Greenfield	IN	39.7933	-85.7725
Greenfield	MA	42.6147	-72.5971
Greenfield	MN	45.0941	-93.6908
Greenfield	MO	37.4161	-93.8429
Greenfield	OH	39.3535	-83.3884
Greenfield	OK	35.7291	-98.3775
Greenfield	TN	36.1651	-88.8073
Greenfield	WI	42.9606	-88.0057
Greenfields	PA	40.3632	-75.9562
Greenhills	OH	39.267	-84.5194
Greenhorn	CA	39.903	-120.759
Greenhorn	OR	44.7087	-118.4967
Greenland	AR	35.9962	-94.1909
Greenland	MI	46.7804	-89.0952
Greenlawn	NY	40.8635	-73.3658
Greenleaf	ID	43.6726	-116.8214
Greenleaf	KS	39.7267	-96.9798
Greenleaf	WI	44.3169	-88.0972
Greenock	PA	40.3132	-79.8042
Greenport	NY	41.1024	-72.3668
Greenport West	NY	41.0902	-72.3846
Greens Farms	CT	41.1241	-73.3227
Greens Fork	IN	39.8915	-85.0392
Greens Landing	PA	41.9362	-76.5456
Greensboro	AL	32.701	-87.5937
Greensboro	FL	30.571	-84.7229
Greensboro	GA	33.5636	-83.1891
Greensboro	IN	39.8785	-85.464
Greensboro	MD	38.9764	-75.8081
Greensboro	NC	36.0949	-79.8236
Greensboro	PA	39.7921	-79.913
Greensboro	VT	44.579	-72.3155
Greensboro Bend	VT	44.5614	-72.2656
Greensburg	IN	39.351	-85.5012
Greensburg	KS	37.6049	-99.2896
Greensburg	KY	37.2595	-85.4934
Greensburg	LA	30.8296	-90.6699
Greensburg	MD	39.6808	-77.5615
Greensburg	PA	40.3112	-79.5444
Greentop	MO	40.3506	-92.5661
Greentown	IN	40.4775	-85.9625
Greentown	OH	40.9266	-81.4015
Greentree	NJ	39.8987	-74.9617
Greenup	IL	39.2479	-88.16
Greenup	KY	38.5718	-82.8263
Greenvale	NY	40.812	-73.6263
Greenvale	TN	36.0055	-86.2012
Greenview	CA	41.5449	-122.921
Greenview	IL	40.0849	-89.7405
Greenview	WV	37.996	-81.8194
Greenville	AL	31.8431	-86.637
Greenville	CA	40.1336	-120.9453
Greenville	DE	39.7748	-75.604
Greenville	FL	30.4668	-83.6353
Greenville	GA	33.0309	-84.7163
Greenville	IA	43.017	-95.1461
Greenville	IL	38.8866	-89.3894
Greenville	IN	38.3726	-85.9822
Greenville	KY	37.2105	-87.1776
Greenville	ME	45.4661	-69.5779
Greenville	MI	43.1796	-85.254
Greenville	MO	37.1279	-90.4479
Greenville	MS	33.3835	-91.0523
Greenville	NC	35.5964	-77.3753
Greenville	NH	42.7729	-71.8009
Greenville	NY	42.4138	-74.0203
Greenville	OH	40.1047	-84.6214
Greenville	OK	34.0044	-97.1213
Greenville	PA	41.4051	-80.3838
Greenville	RI	41.8799	-71.5524
Greenville	SC	34.8369	-82.363
Greenville	TX	33.1119	-96.1103
Greenville	VA	38.0035	-79.1539
Greenville	WI	44.2841	-88.5473
Greenville	WV	37.7218	-81.8733
Greenwald	MN	45.6014	-94.8593
Greenwater	WA	47.1442	-121.6285
Greenway	AR	36.3406	-90.2221
Greenwich	CT	41.0278	-73.6269
Greenwich	KS	37.7834	-97.2031
Greenwich	NJ	40.6849	-75.1338
Greenwich	NY	43.0865	-73.4967
Greenwich	OH	41.0314	-82.5188
Greenwood	AR	35.2269	-94.2764
Greenwood	CO	39.6159	-104.9117
Greenwood	DE	38.8072	-75.59
Greenwood	FL	30.8727	-85.1612
Greenwood	IL	42.3954	-88.3838
Greenwood	IN	39.603	-86.1085
Greenwood	LA	32.4315	-93.9599
Greenwood	MN	44.913	-93.554
Greenwood	MO	38.8421	-94.3335
Greenwood	MS	33.5125	-90.199
Greenwood	NE	40.9617	-96.443
Greenwood	PA	40.5371	-78.3545
Greenwood	SC	34.1954	-82.1537
Greenwood	WI	44.7654	-90.599
Greenwood Colony	SD	43.2145	-98.1536
Greenwood Lake	NY	41.2211	-74.2876
Greer	AZ	34.0058	-109.4606
Greer	SC	34.9333	-82.2308
Greers Ferry	AR	35.575	-92.166
Gregory	AR	35.1533	-91.3342
Gregory	OK	36.1697	-95.5741
Gregory	SD	43.23	-99.4209
Gregory	TX	27.9232	-97.2909
Greigsville	NY	42.8307	-77.9014
Greilickville	MI	44.8011	-85.6701
Grenada	CA	41.6401	-122.5266
Grenada	MS	33.7814	-89.8115
Grenelefe	FL	28.0492	-81.5474
Grenloch	NJ	39.7827	-75.0555
Grenola	KS	37.3503	-96.4497
Grenora	ND	48.6199	-103.9367
Grenville	NM	36.5905	-103.6146
Grenville	SD	45.467	-97.3902
Gresham	NE	41.0284	-97.4011
Gresham	OR	45.5023	-122.4416
Gresham	WI	44.8486	-88.7861
Gresham Park	GA	33.707	-84.312
Gretna	FL	30.5796	-84.711
Gretna	LA	29.9109	-90.0517
Gretna	NE	41.1279	-96.1969
Gretna	VA	36.9495	-79.3626
Grey Eagle	MN	45.8243	-94.7491
Grey Forest	TX	29.6157	-98.6833
Greybull	WY	44.4865	-108.0557
Greycliff	MT	45.7587	-109.7798
Gridley	CA	39.3622	-121.6971
Gridley	IL	40.7437	-88.8809
Gridley	KS	38.1011	-95.8815
Grier	PA	40.8268	-76.0579
Griffin	GA	33.2432	-84.2719
Griffin	IN	38.2043	-87.9149
Griffith	IN	41.5276	-87.4239
Griffith Creek	TN	35.276	-85.536
Griffithville	AR	35.1231	-91.645
Grifton	NC	35.38	-77.4425
Griggstown	NJ	40.4399	-74.5983
Griggsville	IL	39.7078	-90.7276
Grill	PA	40.2986	-75.9347
Grimes	AL	31.2999	-85.4503
Grimes	CA	39.0742	-121.8988
Grimes	IA	41.6778	-93.8023
Grimesland	NC	35.5671	-77.1982
Grimsley	TN	36.2761	-84.9969
Grindstone	PA	40.0219	-79.8231
Grinnell	IA	41.7352	-92.7249
Grinnell	KS	39.1266	-100.6311
Grissom AFB	IN	40.6571	-86.1454
Griswold	IA	41.2343	-95.1394
Grizzly Flats	CA	38.6357	-120.5354
Groesbeck	OH	39.229	-84.5959
Groesbeck	TX	31.5256	-96.5281
Groom	TX	35.2077	-101.1055
Gross	NE	42.9461	-98.5697
Grosse Pointe	MI	42.3839	-82.9039
Grosse Pointe Farms	MI	42.3975	-82.8892
Grosse Pointe Park	MI	42.3739	-82.9234
Grosse Pointe Woods	MI	42.4393	-82.899
Grosse Tete	LA	30.4154	-91.4394
Groton	CT	41.3251	-72.0669
Groton	MA	42.6116	-71.5647
Groton	NY	42.5834	-76.3599
Groton	SD	45.4517	-98.1001
Groton	VT	44.2189	-72.2011
Groton Long Point	CT	41.3142	-72.0102
Grottoes	VA	38.2697	-78.8259
Grove	FL	26.9067	-82.3261
Grove	MN	45.1492	-94.6825
Grove	OH	39.8858	-83.097
Grove	OK	36.585	-94.7872
Grove	PA	41.1571	-80.0886
Grove Hill	AL	31.6987	-87.7729
Groveland	CA	37.832	-120.2416
Groveland	FL	28.6102	-81.8271
Groveland	ID	43.2235	-112.3755
Groveland	IN	39.7624	-86.7229
Groveland Station	NY	42.6634	-77.7667
Groveport	OH	39.8573	-82.8914
Grover	CO	40.8691	-104.2259
Grover	NC	35.1717	-81.4581
Grover	SC	33.1092	-80.592
Grover	WY	42.802	-110.9405
Grover Beach	CA	35.1209	-120.6197
Grover Hill	OH	41.019	-84.4776
Groverton	IN	41.3758	-86.506
Groves	TX	29.946	-93.9167
Grovespring	MO	37.4039	-92.6068
Groveton	NH	44.6114	-71.5175
Groveton	TX	31.057	-95.1264
Groveton	VA	38.7498	-77.1074
Grovetown	GA	33.4498	-82.208
Groveville	NJ	40.1701	-74.6513
Grubbs	AR	35.654	-91.0755
Gruetli-Laager	TN	35.3726	-85.6374
Grundy	VA	37.2672	-82.0946
Grundy Center	IA	42.3637	-92.774
Gruver	IA	43.3931	-94.7036
Gruver	TX	36.2605	-101.4071
Grygla	MN	48.2997	-95.624
Gu Oidak	AZ	31.9203	-112.0241
Gu-Win	AL	33.9443	-87.8704
Guadalupe	AZ	33.3665	-111.9632
Guadalupe	CA	34.9649	-120.5731
Guadalupe Guerra	TX	26.4108	-99.0819
Guayabal	PR	18.076	-66.5017
Guayama	PR	17.9738	-66.1115
Guayanilla	PR	18.0218	-66.791
Guaynabo	PR	18.384	-66.1149
Guerneville	CA	38.5172	-122.9899
Guernsey	IA	41.6506	-92.346
Guernsey	WY	42.2648	-104.7429
Guerra	TX	26.8826	-98.8949
Gueydan	LA	30.029	-92.507
Guffey	CO	38.7607	-105.5098
Guide Rock	NE	40.0737	-98.3288
Guilford	ME	45.1786	-69.395
Guilford	MO	40.1686	-94.736
Guilford	NY	42.4073	-75.4854
Guilford	PA	39.9173	-77.5995
Guilford Center	CT	41.2805	-72.6762
Guilford Lake	OH	40.796	-80.8736
Guin	AL	33.9832	-87.9024
Guinda	CA	38.8274	-122.1984
Guion	AR	35.9268	-91.9389
Gulf	NC	35.5576	-79.2808
Gulf Breeze	FL	30.3683	-87.1734
Gulf Gate	FL	27.2577	-82.5076
Gulf Hills	MS	30.4289	-88.8121
Gulf Park Estates	MS	30.3793	-88.7579
Gulf Shores	AL	30.2758	-87.7013
Gulf Stream	FL	26.486	-80.0574
Gulfcrest	AL	30.9911	-88.2422
Gulfport	FL	27.7464	-82.7099
Gulfport	IL	40.809	-91.0841
Gulfport	MS	30.4195	-89.069
Gulkana	AK	62.2154	-145.445
Gully	MN	47.7684	-95.6229
Gum Springs	AR	34.0639	-93.0957
Gumbranch	GA	31.8367	-81.6838
Gumlog	GA	34.4989	-83.093
Gun Barrel	TX	32.3282	-96.1318
Gun Club Estates	FL	26.6754	-80.1084
Gunbarrel	CO	40.0632	-105.1717
Gunn	MO	38.666	-94.164
Gunnison	CO	38.548	-106.9246
Gunnison	MS	33.9431	-90.9466
Gunnison	UT	39.1569	-111.8135
Gunter	TX	33.4163	-96.8208
Guntersville	AL	34.3679	-86.2523
Guntown	MS	34.4451	-88.6638
Gurabo	PR	18.2526	-65.9786
Gurdon	AR	33.916	-93.1539
Gurley	AL	34.7014	-86.3803
Gurley	NE	41.3215	-102.9738
Gurnee	IL	42.3701	-87.9368
Gustavus	AK	58.4347	-135.7282
Gustine	CA	37.2525	-120.9955
Gustine	TX	31.8457	-98.4025
Guthrie	KY	36.6513	-87.1715
Guthrie	OK	35.8765	-97.4087
Guthrie	TX	33.6226	-100.3284
Guthrie Center	IA	41.6779	-94.4992
Gutierrez	TX	26.3405	-98.6329
Guttenberg	IA	42.7886	-91.1088
Guttenberg	NJ	40.7928	-74.0046
Guy	AR	35.3273	-92.3367
Guymon	OK	36.6901	-101.477
Guys	TN	35.0152	-88.5349
Guys Mills	PA	41.632	-79.9767
Guyton	GA	32.3323	-81.3904
Guánica	PR	17.9684	-66.9292
Gwinn	MI	46.2854	-87.4419
Gwinner	ND	46.231	-97.6561
Gwynn	VA	37.4956	-76.2866
Gwynneville	IN	39.662	-85.6491
Gypsum	CO	39.6202	-106.9564
Gypsum	KS	38.7058	-97.4266
Gypsy	WV	39.3648	-80.307
H. Cuellar Estates	TX	26.5611	-99.1258
H. Rivera Colón	PR	18.3493	-66.2763
Hachita	NM	31.9153	-108.3252
Hacienda Heights	CA	33.9959	-117.973
Hacienda San José	PR	18.2397	-66.0737
Hackberry	AZ	35.3401	-113.7256
Hackberry	LA	29.965	-93.4102
Hackberry	TX	33.1497	-96.9183
Hackensack	MN	46.9265	-94.516
Hackensack	NJ	40.8894	-74.0457
Hackett	AR	35.188	-94.4103
Hackettstown	NJ	40.8537	-74.8249
Hackleburg	AL	34.2694	-87.8304
Hackneyville	AL	33.0547	-85.9344
Hadar	NE	42.1072	-97.451
Haddam	KS	39.8553	-97.3043
Haddon Heights	NJ	39.8791	-75.0659
Haddonfield	NJ	39.8954	-75.0344
Hadley	MN	44.0018	-95.8556
Hadley	NY	43.3125	-73.8467
Haena	HI	22.2185	-159.5611
Hagaman	NY	42.9707	-74.1598
Hagan	GA	32.1531	-81.9299
Hagarville	AR	35.515	-93.3321
Hager	WI	44.6021	-92.5335
Hagerman	ID	42.816	-114.8977
Hagerman	NM	33.1158	-104.3319
Hagerstown	IN	39.9146	-85.1543
Hagerstown	MD	39.6402	-77.7227
Hague	ND	46.0289	-99.9991
Hahira	GA	30.9965	-83.3815
Hahnville	LA	29.9613	-90.424
Haigler	NE	40.0121	-101.9386
Haigler Creek	AZ	34.2196	-110.9714
Haiku-Pauwela	HI	20.9209	-156.3019
Hailesboro	NY	44.3116	-75.433
Hailey	ID	43.5127	-114.2995
Haileyville	OK	34.8542	-95.5786
Haines	AK	59.2604	-135.4722
Haines	FL	28.1128	-81.6165
Haines	OR	44.9123	-117.9396
Haines Falls	NY	42.197	-74.1009
Hainesburg	NJ	40.9572	-75.0522
Hainesville	IL	42.3362	-88.0734
Haivana Nakya	AZ	32.0052	-111.7124
Halaula	HI	20.2171	-155.7765
Halawa	HI	21.3753	-157.9185
Halbur	IA	42.0053	-94.9719
Halchita	UT	37.1506	-109.9037
Hale	MO	39.6051	-93.3433
Hale Center	TX	34.0661	-101.8463
Haleburg	AL	31.41	-85.1381
Haledon	NJ	40.937	-74.1889
Haleiwa	HI	21.6024	-158.0956
Hales Corners	WI	42.9412	-88.0495
Halesite	NY	40.8863	-73.4125
Haleyville	AL	34.2338	-87.6176
Half Moon	NC	34.8298	-77.4591
Half Moon Bay	CA	37.4673	-122.4405
Halfway	MD	39.6157	-77.7711
Halfway	MO	37.6188	-93.2405
Halfway	OR	44.878	-117.1097
Halfway House	PA	40.2796	-75.6405
Halibut Cove	AK	59.5696	-151.2238
Halifax	NC	36.3255	-77.5901
Halifax	PA	40.4629	-76.9325
Halifax	VA	36.7612	-78.9276
Haliimaile	HI	20.8629	-156.3285
Hall	MT	46.5867	-113.1971
Hall	NY	42.7965	-77.068
Hall Summit	LA	32.177	-93.3051
Hallam	NE	40.5365	-96.7868
Hallam	PA	40.0024	-76.6042
Hallandale Beach	FL	25.984	-80.1408
Hallett	OK	36.2319	-96.5679
Hallettsville	TX	29.4431	-96.9435
Halley	AR	33.5363	-91.3237
Halliday	ND	47.352	-102.3388
Hallock	MN	48.7654	-96.9425
Hallowell	KS	37.1734	-95.0027
Hallowell	ME	44.2872	-69.818
Halls	TN	36.0817	-83.9344
Halls Crossing	UT	37.4658	-110.6654
Hallsboro	NC	34.3189	-78.5934
Hallsburg	TX	31.5363	-96.9457
Hallstead	PA	41.9618	-75.747
Hallsville	MO	39.1194	-92.2268
Hallsville	TX	32.4992	-94.5678
Halltown	MO	37.1945	-93.6291
Hallwood	VA	37.8774	-75.5895
Halma	MN	48.6605	-96.5977
Halsey	NE	41.9033	-100.2698
Halsey	OR	44.3828	-123.1095
Halstad	MN	47.3511	-96.8257
Halstead	KS	38.0018	-97.5085
Haltom	TX	32.8177	-97.2712
Ham Lake	MN	45.2539	-93.1948
Hamberg	ND	47.7633	-99.516
Hambleton	WV	39.081	-79.6456
Hamburg	AR	33.2248	-91.7972
Hamburg	IA	40.6062	-95.6547
Hamburg	IL	39.2323	-90.7156
Hamburg	IN	39.3817	-85.2523
Hamburg	MN	44.7325	-93.9632
Hamburg	NJ	41.1488	-74.5734
Hamburg	NY	42.7234	-78.8348
Hamburg	OH	39.6484	-82.6645
Hamburg	PA	40.5562	-75.9824
Hamden	OH	39.1585	-82.5255
Hamel	IL	38.8925	-89.8387
Hamer	ID	43.9267	-112.2062
Hamer	SC	34.4745	-79.3254
Hamersville	OH	38.919	-83.9854
Hamill	SD	43.594	-99.6932
Hamilton	AL	34.1387	-87.9708
Hamilton	CA	39.7427	-122.0109
Hamilton	GA	32.7647	-84.8753
Hamilton	IA	41.1705	-92.9041
Hamilton	IL	40.3915	-91.3613
Hamilton	IN	41.5402	-84.9198
Hamilton	KS	37.9806	-96.1638
Hamilton	MO	39.7435	-94.0024
Hamilton	MS	33.7466	-88.4076
Hamilton	MT	46.2516	-114.16
Hamilton	NC	35.9444	-77.2067
Hamilton	ND	48.808	-97.4517
Hamilton	NY	42.8285	-75.553
Hamilton	OH	39.3934	-84.5658
Hamilton	TX	31.7004	-98.1197
Hamilton	VA	39.135	-77.664
Hamilton	WA	48.5225	-121.9953
Hamilton Branch	CA	40.2773	-121.0961
Hamilton College	NY	43.0527	-75.4077
Hamilton Square	NJ	40.225	-74.6505
Hamler	OH	41.2282	-84.0355
Hamlet	IL	41.3117	-90.7331
Hamlet	IN	41.3794	-86.5832
Hamlet	NC	34.8892	-79.7106
Hamlet	NE	40.3845	-101.2345
Hamlin	KS	39.9155	-95.6275
Hamlin	NY	43.3023	-77.9217
Hamlin	TX	32.89	-100.1325
Hamlin	WV	38.2779	-82.102
Hammett	ID	42.9441	-115.4655
Hammon	OK	35.6323	-99.3832
Hammond	IL	39.8034	-88.5946
Hammond	IN	41.6187	-87.4949
Hammond	LA	30.5056	-90.4565
Hammond	MN	44.2227	-92.3737
Hammond	NY	44.4464	-75.6935
Hammond	WI	44.969	-92.4381
Hammondsport	NY	42.4087	-77.2229
Hammondville	AL	34.5662	-85.6403
Hammonton	NJ	39.6608	-74.767
Hamorton	PA	39.8676	-75.6516
Hampden	ME	44.7476	-68.8399
Hampden	ND	48.5396	-98.6543
Hampden-Sydney	VA	37.244	-78.4757
Hampshire	IL	42.1156	-88.5052
Hampstead	MD	39.6146	-76.8548
Hampstead	NC	34.3625	-77.7543
Hampton	AR	33.5348	-92.4666
Hampton	FL	29.8641	-82.1388
Hampton	GA	33.3777	-84.299
Hampton	IA	42.742	-93.205
Hampton	IL	41.5565	-90.4034
Hampton	MD	39.4248	-76.5665
Hampton	MN	44.6088	-93.0026
Hampton	NE	40.8811	-97.8875
Hampton	NH	42.9439	-70.8254
Hampton	NJ	40.7046	-74.9715
Hampton	PA	39.9244	-77.0499
Hampton	SC	32.8676	-81.1094
Hampton	TN	36.2773	-82.1728
Hampton	VA	37.048	-76.2973
Hampton Bays	NY	40.8647	-72.5181
Hampton Beach	NH	42.914	-70.8118
Hampton Manor	NY	42.6206	-73.7301
Hamshire	TX	29.8548	-94.3207
Hamtramck	MI	42.3954	-83.0559
Hana	HI	20.774	-156.0143
Hanaford	IL	37.9552	-88.831
Hanahan	SC	32.9306	-80.0036
Hanalei	HI	22.2038	-159.4977
Hanamaulu	HI	21.9969	-159.3471
Hanapepe	HI	21.9133	-159.5882
Hanceville	AL	34.064	-86.7644
Hancock	IA	41.3946	-95.3597
Hancock	MD	39.7046	-78.1633
Hancock	MI	47.1367	-88.5978
Hancock	MN	45.4976	-95.7948
Hancock	NH	42.9746	-71.9801
Hancock	NY	41.953	-75.2821
Hancock	WI	44.1333	-89.521
Hancocks Bridge	NJ	39.5053	-75.4593
Handley	WV	38.191	-81.3748
Hanford	CA	36.3277	-119.6546
Hanging Rock	OH	38.56	-82.7276
Hankins	NY	41.8232	-75.0842
Hankinson	ND	46.074	-96.891
Hanksville	UT	38.372	-110.7135
Hanksville	VT	44.2534	-72.9609
Hanley Falls	MN	44.6918	-95.6194
Hanley Hills	MO	38.6855	-90.3248
Hanlontown	IA	43.2809	-93.3789
Hanna	IL	40.6932	-89.805
Hanna	IN	41.412	-86.7794
Hanna	OK	35.2021	-95.8892
Hanna	WY	41.8698	-106.5596
Hannaford	ND	47.3142	-98.1889
Hannah	ND	48.9729	-98.6903
Hannahs Mill	GA	32.9373	-84.3409
Hannasville	PA	41.4718	-79.9314
Hannawa Falls	NY	44.6007	-74.9754
Hannibal	MO	39.7102	-91.394
Hannibal	NY	43.3194	-76.5777
Hannibal	OH	39.6718	-80.8741
Hanover	AL	33.0029	-86.2009
Hanover	IL	42.2552	-90.2736
Hanover	IN	38.7075	-85.4672
Hanover	KS	39.8932	-96.8751
Hanover	MI	42.1005	-84.5545
Hanover	MN	45.1578	-93.6628
Hanover	NH	43.7116	-72.2731
Hanover	NM	32.8148	-108.0897
Hanover	OH	40.0819	-82.2769
Hanover	PA	39.8118	-76.9836
Hanover	VA	37.7721	-77.375
Hanover	WI	42.6389	-89.171
Hanover Park	IL	41.9825	-88.1429
Hanoverton	OH	40.7547	-80.9355
Hansboro	ND	48.9524	-99.3802
Hanscom AFB	MA	42.4582	-71.2793
Hansell	IA	42.7578	-93.1041
Hansen	ID	42.5314	-114.3012
Hansford	WV	38.2056	-81.3978
Hanska	MN	44.1487	-94.4945
Hanson	KY	37.4188	-87.4807
Hanson	MA	42.065	-70.8498
Hanson	OK	35.438	-94.6984
Hanston	KS	38.123	-99.7127
Hansville	WA	47.9101	-122.5711
Hapeville	GA	33.6609	-84.4094
Happy	TX	34.7416	-101.8571
Happy Camp	CA	41.8159	-123.3928
Happy Valley	AK	59.8985	-151.5289
Happy Valley	CA	40.4661	-122.418
Happy Valley	NM	32.4279	-104.2898
Happy Valley	OR	45.436	-122.5101
Happys Inn	MT	48.0583	-115.1269
Harahan	LA	29.9364	-90.2027
Haralson	GA	33.2293	-84.5687
Harbine	NE	40.1916	-96.9741
Harbison Canyon	CA	32.8273	-116.8381
Harbor	OR	42.0367	-124.252
Harbor Beach	MI	43.8448	-82.6546
Harbor Bluffs	FL	27.9078	-82.8265
Harbor Hills	NY	40.7886	-73.749
Harbor Hills	OH	39.9391	-82.4324
Harbor Island	SC	32.4083	-80.4382
Harbor Isle	NY	40.6025	-73.6647
Harbor Springs	MI	45.4325	-84.9891
Harbor View	OH	41.6933	-83.4448
Harborton	VA	37.6596	-75.8332
Harbour Heights	FL	26.993	-82.006
Harcourt	IA	42.2606	-94.1745
Hard Rock	AZ	36.0302	-110.5042
Hardeeville	SC	32.2953	-81.041
Hardesty	OK	36.6148	-101.1937
Hardin	IL	39.159	-90.6231
Hardin	KY	36.7651	-88.3022
Hardin	MO	39.2676	-93.8313
Hardin	MT	45.7422	-107.6082
Hardin	TX	30.1492	-94.7377
Harding	IL	41.5178	-88.8489
Harding	MN	46.1191	-94.0368
Harding Gill Tract	TX	26.4284	-98.0154
Harding-Birch Lakes	AK	64.3813	-146.5306
Hardinsburg	IN	38.4665	-86.2764
Hardinsburg	KY	37.7714	-86.4508
Hardtner	KS	37.0144	-98.6492
Hardwick	CA	36.4026	-119.7208
Hardwick	GA	33.0456	-83.2488
Hardwick	MN	43.7742	-96.1975
Hardwick	VT	44.497	-72.3645
Hardwood Acres	MI	44.7196	-85.8221
Hardy	AR	36.3196	-91.4815
Hardy	IA	42.8102	-94.0512
Hardy	MT	47.1825	-111.8155
Hardy	NE	40.0114	-97.9238
Hardyville	KY	37.2542	-85.7933
Harford	PA	41.782	-75.7062
Hargill	TX	26.4423	-98.0146
Haring	MI	44.2818	-85.4008
Harker Heights	TX	31.0567	-97.6442
Harkers Island	NC	34.698	-76.5555
Harlan	IA	41.6495	-95.3268
Harlan	IN	41.1976	-84.923
Harlan	KY	36.8413	-83.3195
Harlansburg	PA	41.0187	-80.1848
Harleigh	PA	40.9862	-75.9703
Harlem	FL	26.7324	-80.9518
Harlem	GA	33.4353	-82.3161
Harlem	MT	48.5319	-108.7847
Harlem Heights	FL	26.5151	-81.9282
Harleysville	PA	40.2784	-75.3879
Harleyville	SC	33.2131	-80.4478
Harlingen	NJ	40.4515	-74.6546
Harlingen	TX	26.1912	-97.6974
Harlowton	MT	46.4368	-109.8351
Harman	WV	38.9211	-79.5246
Harmon	IL	41.7235	-89.5539
Harmon	ND	46.9544	-100.957
Harmonsburg	PA	41.6655	-80.3142
Harmony	IL	42.1589	-88.5286
Harmony	IN	39.5337	-87.0731
Harmony	MN	43.554	-92.0075
Harmony	NC	35.958	-80.7744
Harmony	NJ	40.7512	-75.1378
Harmony	PA	40.8013	-80.1249
Harmony	RI	41.8994	-71.6091
Harmony Grove	CA	33.1007	-117.138
Harmonyville	VT	43.0363	-72.6674
Harold	FL	30.6738	-86.8474
Harper	IA	41.3637	-92.0509
Harper	KS	37.2851	-98.0276
Harper	OR	43.857	-117.6265
Harper	TX	30.2661	-99.2726
Harper Woods	MI	42.439	-82.9293
Harpers Ferry	IA	43.2008	-91.1522
Harpers Ferry	WV	39.3252	-77.7414
Harpersville	AL	33.3177	-86.4284
Harperville	MS	32.4928	-89.4879
Harpster	OH	40.7384	-83.2502
Harrah	OK	35.472	-97.1827
Harrah	WA	46.4061	-120.541
Harrell	AR	33.5099	-92.4001
Harrells	NC	34.7278	-78.2015
Harrellsville	NC	36.3017	-76.7918
Harrietta	MI	44.3091	-85.7006
Harriman	NY	41.3091	-74.1441
Harriman	TN	35.9304	-84.5626
Harrington	DE	38.9241	-75.5718
Harrington	WA	47.4802	-118.2553
Harrington Park	NJ	40.9917	-73.9802
Harris	IA	43.4451	-95.4372
Harris	KS	38.3208	-95.4475
Harris	MN	45.5978	-92.9886
Harris	MO	40.3061	-93.3504
Harris Hill	NY	42.973	-78.6793
Harrisburg	AR	35.5638	-90.7216
Harrisburg	IL	37.7377	-88.5458
Harrisburg	MO	39.1402	-92.4596
Harrisburg	NC	35.3075	-80.6456
Harrisburg	NE	41.5505	-103.7267
Harrisburg	OH	40.8873	-81.23
Harrisburg	OR	44.2703	-123.1626
Harrisburg	PA	40.2759	-76.885
Harrisburg	SD	43.4343	-96.7124
Harrison	AR	36.2426	-93.1176
Harrison	GA	32.8264	-82.7258
Harrison	ID	47.4695	-116.8086
Harrison	IL	37.7976	-89.336
Harrison	MI	44.013	-84.8106
Harrison	MT	45.7044	-111.7844
Harrison	NE	42.6881	-103.8825
Harrison	NJ	40.743	-74.1529
Harrison	NY	41.0235	-73.7193
Harrison	OH	39.2566	-84.7862
Harrison	PA	40.3548	-79.6502
Harrison	SD	43.4311	-98.5267
Harrison	TN	35.125	-85.1471
Harrison	WI	44.1922	-88.2941
Harrison Lake	IN	39.1845	-86.0262
Harrisonburg	LA	31.7685	-91.823
Harrisonburg	VA	38.4363	-78.8733
Harrisonville	MO	38.6525	-94.347
Harrisonville	NJ	39.6857	-75.2773
Harriston	VA	38.2083	-78.826
Harristown	IL	39.8428	-89.0607
Harrisville	MI	44.6575	-83.2946
Harrisville	OH	40.1814	-80.8864
Harrisville	PA	41.1364	-80.0107
Harrisville	RI	41.9675	-71.6771
Harrisville	UT	41.2853	-111.986
Harrisville	WI	43.8843	-89.4099
Harrisville	WV	39.2119	-81.0485
Harrod	OH	40.7072	-83.9214
Harrodsburg	IN	39.0171	-86.5541
Harrodsburg	KY	37.7681	-84.8488
Harrogate	TN	36.5752	-83.6462
Harrold	SD	44.5258	-99.7416
Harrold	TX	34.0676	-99.0331
Hart	MI	43.6966	-86.3673
Hart	TX	34.3858	-102.115
Hartford	AL	31.1053	-85.6912
Hartford	AR	35.0234	-94.3794
Hartford	CT	41.7659	-72.6816
Hartford	IA	41.4577	-93.4038
Hartford	IL	38.8131	-90.0921
Hartford	IN	40.4537	-85.3732
Hartford	KS	38.3084	-95.9566
Hartford	KY	37.4534	-86.8898
Hartford	MI	42.205	-86.1661
Hartford	SD	43.6195	-96.937
Hartford	VT	43.6667	-72.3377
Hartford	WI	43.3225	-88.3777
Hartford	WV	38.995	-81.9881
Hartford (Croton)	OH	40.2399	-82.6908
Hartington	NE	42.6202	-97.2671
Hartland	CA	36.6539	-118.9588
Hartland	IL	42.3631	-88.5086
Hartland	ME	44.8856	-69.4692
Hartland	MI	42.6645	-83.7438
Hartland	MN	43.8042	-93.4844
Hartland	VT	43.5426	-72.4011
Hartland	WI	43.1024	-88.3356
Hartland Colony	MT	48.952	-109.4483
Hartleton	PA	40.9002	-77.1564
Hartley	CA	38.4204	-121.9508
Hartley	IA	43.1791	-95.4768
Hartley	TX	35.8982	-102.3966
Hartline	WA	47.6894	-119.1081
Hartly	DE	39.1683	-75.7124
Hartman	AR	35.4353	-93.6282
Hartman	CO	38.1211	-102.2216
Hartrandt	WY	42.8836	-106.3492
Harts	WV	38.0471	-82.1293
Hartsburg	IL	40.2506	-89.4411
Hartsburg	MO	38.6972	-92.307
Hartsdale	NY	41.0154	-73.8036
Hartsel	CO	39.0226	-105.8006
Hartselle	AL	34.4404	-86.9404
Hartshorne	OK	34.8388	-95.5619
Hartstown	PA	41.5485	-80.3846
Hartsville	IN	39.267	-85.6992
Hartsville	SC	34.366	-80.0833
Hartsville/Trousdale County	TN	36.393	-86.1567
Hartville	MO	37.2503	-92.5133
Hartville	OH	40.9615	-81.3351
Hartville	WY	42.3276	-104.7245
Hartwell	GA	34.3496	-82.928
Hartwell	MO	38.4315	-93.9339
Hartwick	IA	41.7856	-92.3452
Hartwick	NY	42.6586	-75.0611
Hartwick Seminary	NY	42.6522	-74.9602
Hartz Lake	IN	41.1779	-86.498
Harvard	IL	42.4296	-88.6211
Harvard	NE	40.6201	-98.0961
Harvel	IL	39.3577	-89.5322
Harvest	AL	34.8551	-86.7586
Harvey	IA	41.3179	-92.9227
Harvey	IL	41.6076	-87.652
Harvey	LA	29.8888	-90.0664
Harvey	MI	46.4836	-87.3567
Harvey	ND	47.7782	-99.9307
Harvey Cedars	NJ	39.6996	-74.1415
Harveys Lake	PA	41.3647	-76.0447
Harveysburg	OH	39.5029	-83.9906
Harveyville	KS	38.7891	-95.9625
Harviell	MO	36.6564	-90.4789
Harwich Center	MA	41.6921	-70.0663
Harwich Port	MA	41.6734	-70.0654
Harwick	PA	40.5562	-79.8054
Harwood	MO	37.9567	-94.1539
Harwood	ND	46.977	-96.881
Harwood	TX	29.6666	-97.5013
Harwood Heights	IL	41.9663	-87.8056
Hasbrouck Heights	NJ	40.8628	-74.0752
Hashtown	IN	39.0239	-86.9232
Haskell	AR	34.5092	-92.6419
Haskell	OK	35.819	-95.6804
Haskell	TX	33.1598	-99.732
Haskins	OH	41.4648	-83.7043
Haslet	TX	32.9665	-97.3378
Haslett	MI	42.7521	-84.3974
Hasley Canyon	CA	34.4816	-118.6667
Hassell	NC	35.9086	-77.2764
Hasson Heights	PA	41.4486	-79.6766
Hastings	FL	29.7144	-81.4992
Hastings	IA	41.0252	-95.4947
Hastings	MI	42.6501	-85.2884
Hastings	MN	44.7318	-92.8545
Hastings	NE	40.5963	-98.3903
Hastings	OK	34.2243	-98.1087
Hastings	PA	40.6647	-78.7093
Hastings-on-Hudson	NY	40.988	-73.8812
Hasty	CO	38.1023	-102.9697
Haswell	CO	38.4525	-103.165
Hat Creek	CA	40.7898	-121.4745
Hat Island	WA	48.0134	-122.3207
Hatboro	PA	40.1774	-75.1055
Hatch	NM	32.6731	-107.162
Hatch	UT	37.6492	-112.4349
Hatfield	AR	34.4845	-94.3799
Hatfield	IN	37.904	-87.2207
Hatfield	MA	42.3729	-72.6037
Hatfield	MN	43.9537	-96.1889
Hatfield	PA	40.2771	-75.2989
Hatfield	WI	44.4169	-90.7511
Hathaway Pines	CA	38.1901	-120.3615
Hatillo	PR	18.4838	-66.8222
Hatley	MS	33.9773	-88.4184
Hatley	WI	44.8865	-89.3371
Hato Arriba	PR	18.352	-67.0336
Hato Candal	PR	18.3732	-65.7906
Hato Viejo	PR	18.3598	-66.4811
Hatteras	NC	35.2199	-75.6879
Hattiesburg	MS	31.3073	-89.3174
Hattieville	AR	35.2952	-92.7754
Hatton	AL	34.5607	-87.4138
Hatton	ND	47.637	-97.4583
Hatton	WA	46.7735	-118.8277
Haubstadt	IN	38.2032	-87.5747
Haugan	MT	47.3886	-115.4078
Haugen	WI	45.6076	-91.7786
Haughton	LA	32.5276	-93.5042
Hauppauge	NY	40.8224	-73.2107
Hauser	ID	47.765	-117.0141
Hauula	HI	21.612	-157.9109
Havana	AR	35.1098	-93.526
Havana	FL	30.6303	-84.4138
Havana	IL	40.2951	-90.0578
Havana	KS	37.0921	-95.9419
Havana	ND	45.9542	-97.6185
Havana	TX	26.2522	-98.511
Havelock	IA	42.833	-94.701
Havelock	NC	34.9089	-76.8995
Haven	KS	37.9016	-97.7831
Havensville	KS	39.5112	-96.0764
Haverford College	PA	40.0093	-75.3074
Haverhill	FL	26.691	-80.1217
Haverhill	IA	41.9441	-92.9607
Haverhill	MA	42.7829	-71.0874
Haverstraw	NY	41.1782	-73.9433
Haviland	KS	37.6174	-99.1058
Haviland	NY	41.7646	-73.8979
Haviland	OH	41.0178	-84.5853
Havre	MT	48.5419	-109.678
Havre North	MT	48.5632	-109.6712
Havre de Grace	MD	39.5466	-76.1136
Haw River	NC	36.0919	-79.3589
Hawaiian Acres	HI	19.5325	-155.0497
Hawaiian Beaches	HI	19.5446	-154.9289
Hawaiian Gardens	CA	33.8305	-118.0735
Hawaiian Ocean View	HI	19.0959	-155.775
Hawaiian Paradise Park	HI	19.5873	-154.9731
Hawarden	IA	43.0013	-96.4829
Hawesville	KY	37.8921	-86.7555
Hawi	HI	20.2274	-155.8396
Hawk Cove	TX	32.884	-96.0833
Hawk Point	MO	38.9713	-91.1306
Hawk Run	PA	40.9243	-78.2031
Hawk Springs	WY	41.7853	-104.2651
Hawkeye	IA	42.9378	-91.9504
Hawkins	TX	32.5914	-95.2033
Hawkins	WI	45.5119	-90.7172
Hawkinsville	GA	32.3012	-83.4789
Hawley	MN	46.8731	-96.3193
Hawley	PA	41.4759	-75.176
Hawley	TX	32.6067	-99.8102
Hawleyville	CT	41.4289	-73.3504
Haworth	NJ	40.9627	-73.9975
Haworth	OK	33.8409	-94.657
Hawthorn	PA	41.0205	-79.2832
Hawthorn Woods	IL	42.2358	-88.0675
Hawthorne	CA	33.9148	-118.3481
Hawthorne	FL	29.5937	-82.0945
Hawthorne	NJ	40.957	-74.1586
Hawthorne	NV	38.5253	-118.626
Hawthorne	NY	41.1034	-73.7969
Haxtun	CO	40.6419	-102.6297
Hay Springs	NE	42.6833	-102.6896
Hayden	AL	33.8945	-86.7442
Hayden	AZ	32.995	-110.7799
Hayden	CO	40.4922	-107.2643
Hayden	ID	47.7685	-116.8012
Hayden	IN	38.9714	-85.7389
Hayden Lake	ID	47.7645	-116.7561
Haydenville	OH	39.4799	-82.3214
Hayes	LA	30.1111	-92.9239
Hayes Center	NE	40.511	-101.0204
Hayesville	IA	41.2648	-92.2478
Hayesville	NC	35.045	-83.8179
Hayesville	OH	40.776	-82.2602
Hayesville	OR	44.9793	-122.9737
Hayfield	IA	43.1786	-93.6948
Hayfield	MN	43.8903	-92.847
Hayfield	VA	38.7534	-77.1326
Hayfork	CA	40.5759	-123.1236
Haymarket	VA	38.8122	-77.6363
Haynes	AR	34.8909	-90.7927
Haynes	ND	45.9739	-102.471
Haynesville	LA	32.9663	-93.1381
Hayneville	AL	32.1826	-86.5786
Hays	KS	38.8822	-99.3222
Hays	MT	48.0104	-108.6606
Hays	NC	36.2469	-81.1142
Hays	TX	30.1215	-97.8724
Haysi	VA	37.2159	-82.2867
Haystack	NM	35.3545	-107.9389
Haysville	IN	38.4901	-86.9059
Haysville	KS	37.5661	-97.3535
Haysville	PA	40.5261	-80.1547
Hayti	MO	36.2325	-89.7474
Hayti	PA	39.9869	-75.8441
Hayti	SD	44.6589	-97.2046
Hayti Heights	MO	36.2312	-89.7682
Hayward	CA	37.6268	-122.104
Hayward	MN	43.6499	-93.246
Hayward	MO	36.396	-89.6668
Hayward	WI	46.0066	-91.4897
Haywood	MO	37.0117	-89.6003
Haywood	OK	34.8919	-95.952
Hazard	KY	37.2605	-83.1982
Hazard	NE	41.0915	-99.0772
Hazardville	CT	41.9909	-72.532
Hazel	KY	36.5055	-88.3253
Hazel	SD	44.7582	-97.381
Hazel Crest	IL	41.5742	-87.6893
Hazel Dell	WA	45.6819	-122.6527
Hazel Green	AL	34.9237	-86.5674
Hazel Green	KY	37.8028	-83.4198
Hazel Green	WI	42.5342	-90.4361
Hazel Park	MI	42.4619	-83.0977
Hazel Run	MN	44.7484	-95.7165
Hazelton	ID	42.595	-114.1366
Hazelton	KS	37.0894	-98.4015
Hazelton	ND	46.4857	-100.2811
Hazelwood	MO	38.7947	-90.396
Hazen	AR	34.7814	-91.5581
Hazen	ND	47.2984	-101.6248
Hazen	PA	40.8172	-80.2474
Hazlehurst	GA	31.8641	-82.5993
Hazlehurst	MS	31.8639	-90.3928
Hazleton	IA	42.6185	-91.9061
Hazleton	IN	38.4884	-87.5394
Hazleton	PA	40.9505	-75.9725
Head of the Harbor	NY	40.8977	-73.1615
Headland	AL	31.355	-85.357
Headrick	OK	34.6269	-99.1373
Healdsburg	CA	38.6225	-122.8651
Healdton	OK	34.2315	-97.4872
Healy	AK	63.9596	-148.9708
Healy	KS	38.603	-100.6176
Healy Lake	AK	64.0097	-144.6816
Hearne	TX	30.8771	-96.5952
Heart Butte	MT	48.2896	-112.8338
Heartland	TX	32.6722	-96.4558
Heartwell	NE	40.5699	-98.7891
Heath	AL	31.3448	-86.469
Heath	OH	40.0208	-82.4421
Heath	TX	32.8535	-96.4636
Heath Springs	SC	34.5933	-80.675
Heathcote	NJ	40.391	-74.5777
Heathrow	FL	28.7787	-81.3711
Heathsville	VA	37.9115	-76.4786
Heavener	OK	34.892	-94.6078
Hebbronville	TX	27.325	-98.6857
Heber	CA	32.7325	-115.5294
Heber	UT	40.5417	-111.3874
Heber Springs	AR	35.4996	-92.0293
Heber-Overgaard	AZ	34.4141	-110.5696
Hebgen Lake Estates	MT	44.7692	-111.1905
Hebo	OR	45.226	-123.8586
Hebron	IL	42.4654	-88.4344
Hebron	IN	41.3251	-87.2019
Hebron	KY	39.0638	-84.7083
Hebron	MD	38.4243	-75.6871
Hebron	ND	46.9024	-102.0447
Hebron	NE	40.1687	-97.5863
Hebron	OH	39.9652	-82.4865
Hebron	PA	40.3389	-76.3997
Hebron	TX	33.0462	-96.8871
Hebron	WI	42.9188	-88.6895
Hebron Estates	KY	38.0501	-85.6681
Heceta Beach	OR	44.0242	-124.1178
Hecker	IL	38.3049	-89.9932
Heckscherville	PA	40.721	-76.2669
Hecla	SD	45.8821	-98.1519
Hector	AR	35.4629	-92.9791
Hector	MN	44.7413	-94.7121
Hedgesville	WV	39.5544	-77.9945
Hedley	TX	34.8674	-100.659
Hedrick	IA	41.1713	-92.3079
Hedrick	IN	40.3031	-87.4924
Hedwig	TX	29.7799	-95.5193
Heeia	HI	21.4202	-157.8189
Heeney	CO	39.874	-106.3042
Heflin	AL	33.6474	-85.5693
Heflin	LA	32.4591	-93.2731
Hegins	PA	40.6524	-76.4876
Heidelberg	MN	44.4931	-93.6264
Heidelberg	MS	31.8905	-88.9902
Heidelberg	PA	40.3915	-80.0922
Heidelberg	TX	26.1828	-97.8859
Heidlersburg	PA	39.9471	-77.1496
Heil	ND	46.3892	-101.7012
Heilwood	PA	40.6219	-78.9152
Heimdal	ND	47.7927	-99.6527
Heislerville	NJ	39.2237	-74.9915
Helemano	HI	21.5361	-158.0195
Helen	GA	34.7084	-83.7276
Helen	WV	37.6374	-81.313
Helena	AL	33.2834	-86.8792
Helena	MS	30.4881	-88.5056
Helena	MT	46.5955	-112.0187
Helena	OH	41.3403	-83.2919
Helena	OK	36.5465	-98.2719
Helena	SC	34.2807	-81.6445
Helena Flats	MT	48.2786	-114.2363
Helena Valley Northeast	MT	46.7066	-111.9388
Helena Valley Northwest	MT	46.7295	-112.0581
Helena Valley Southeast	MT	46.6226	-111.9008
Helena Valley West Central	MT	46.6603	-112.0586
Helena West Side	MT	46.5959	-112.1278
Helena-West Helena	AR	34.5314	-90.6201
Helenville	WI	43.0165	-88.6999
Helenwood	TN	36.4342	-84.5534
Helix	OR	45.8506	-118.659
Hellertown	PA	40.5813	-75.3379
Helmer	IN	41.5327	-85.1712
Helmetta	NJ	40.3784	-74.4234
Helmsburg	IN	39.2678	-86.2963
Helmville	MT	46.8565	-112.9668
Helotes	TX	29.578	-98.6805
Helper	UT	39.6896	-110.8596
Heltonville	IN	38.9302	-86.3737
Helvetia	WV	38.7058	-80.1993
Hemby Bridge	NC	35.1087	-80.6249
Hemet	CA	33.7341	-116.9968
Hemingford	NE	42.3213	-103.0754
Hemingway	SC	33.7533	-79.4463
Hemlock	IN	40.4192	-86.0419
Hemlock	MI	43.4216	-84.2399
Hemlock	NY	42.7938	-77.6074
Hemlock	OH	39.5925	-82.1524
Hemlock Farms	PA	41.3158	-75.0498
Hemphill	TX	31.3433	-93.8519
Hempstead	NY	40.7044	-73.6194
Hempstead	TX	30.1006	-96.0777
Henagar	AL	34.6306	-85.7309
Henderson	AR	36.3772	-92.2189
Henderson	GA	32.007	-81.2666
Henderson	IA	41.1399	-95.4303
Henderson	IL	41.0239	-90.3536
Henderson	KY	37.8384	-87.581
Henderson	LA	30.3178	-91.8037
Henderson	MD	39.0749	-75.7661
Henderson	MI	43.0876	-84.1921
Henderson	MN	44.5243	-93.9135
Henderson	NC	36.326	-78.4149
Henderson	NE	40.7803	-97.8122
Henderson	NV	36.009	-115.0268
Henderson	NY	43.848	-76.185
Henderson	TN	35.4431	-88.6566
Henderson	TX	32.1573	-94.7959
Henderson	WV	38.831	-82.1353
Henderson Point	MS	30.314	-89.2862
Hendersonville	NC	35.3243	-82.4563
Hendersonville	PA	40.3007	-80.1583
Hendersonville	TN	36.3073	-86.5989
Hendley	NE	40.1313	-99.9712
Hendricks	MN	44.5086	-96.4264
Hendricks	WV	39.0761	-79.6291
Hendrix	OK	33.7753	-96.4071
Hendron	KY	37.0331	-88.6456
Hendrum	MN	47.2641	-96.8107
Henefer	UT	41.0138	-111.4933
Henlawson	WV	37.8997	-81.9811
Henlopen Acres	DE	38.7256	-75.085
Hennepin	IL	41.2505	-89.3141
Hennepin	OK	34.5172	-97.3454
Hennessey	OK	36.1058	-97.8986
Henniker	NH	43.1815	-71.8188
Henning	IL	40.3069	-87.701
Henning	MN	46.3231	-95.442
Henning	TN	35.6846	-89.5743
Henrietta	MO	39.237	-93.9384
Henrietta	NC	35.2578	-81.8044
Henrietta	PA	40.2625	-78.2977
Henrietta	TX	33.8143	-98.1928
Henriette	MN	45.8713	-93.1197
Henrieville	UT	37.5639	-112.0019
Henry	IL	41.1174	-89.3573
Henry	NE	41.9979	-104.0457
Henry	SD	44.8809	-97.4616
Henry	TN	36.2011	-88.4114
Henry Fork	VA	36.9697	-79.8704
Henryetta	OK	35.4417	-95.9864
Henryville	IN	38.5386	-85.7663
Hensley	AR	34.5104	-92.2095
Hephzibah	GA	33.2923	-82.0957
Hepler	KS	37.6634	-94.97
Heppner	OR	45.3529	-119.5605
Hepzibah	WV	39.3309	-80.334
Herald	CA	38.2884	-121.2311
Herald Harbor	MD	39.0513	-76.5749
Herbst	IN	40.5138	-85.7874
Herbster	WI	46.8422	-91.2419
Herculaneum	MO	38.2576	-90.3931
Hercules	CA	38.0214	-122.2889
Hereford	PA	40.4509	-75.5504
Hereford	TX	34.8226	-102.4002
Herington	KS	38.6969	-96.8072
Heritage	CT	41.4859	-73.2333
Heritage Bay	FL	26.2845	-81.6624
Heritage Creek	KY	38.0907	-85.6092
Heritage Hills	NY	41.3397	-73.7007
Heritage Lake	IL	40.5466	-89.3296
Heritage Lake	IN	39.7371	-86.7072
Heritage Pines	FL	28.4288	-82.6234
Herkimer	KS	39.8924	-96.7089
Herkimer	NY	43.0281	-74.9933
Herlong	CA	40.1417	-120.1397
Herman	MN	45.8105	-96.1414
Herman	NE	41.6738	-96.2167
Hermann	MO	38.6977	-91.4349
Hermansville	MI	45.7081	-87.6072
Hermantown	MN	46.8023	-92.2408
Hermanville	MS	31.9578	-90.8404
Herminie	PA	40.2632	-79.7136
Hermiston	OR	45.8329	-119.2852
Hermitage	AR	33.4474	-92.1715
Hermitage	MO	37.9451	-93.329
Hermitage	PA	41.2296	-80.4407
Hermleigh	TX	32.6408	-100.7505
Hermon	NY	44.4671	-75.2312
Hermosa	SD	43.8399	-103.1905
Hermosa Beach	CA	33.8698	-118.4053
Hernandez	NM	36.0569	-106.1178
Hernando	FL	28.9545	-82.3935
Hernando	MS	34.8496	-89.9924
Hernando Beach	FL	28.4681	-82.6673
Herndon	KS	39.9092	-100.7865
Herndon	PA	40.7123	-76.8526
Herndon	VA	38.9704	-77.3871
Heron	MT	48.0638	-115.9802
Heron Bay	GA	33.339	-84.1922
Heron Lake	MN	43.7981	-95.3198
Herreid	SD	45.8378	-100.0747
Herrick	IL	39.2196	-88.9848
Herrick	SD	43.115	-99.1882
Herricks	NY	40.7567	-73.6635
Herriman	UT	40.4917	-112.0203
Herrin	IL	37.7984	-89.0306
Herrings	NY	44.0231	-75.6493
Herron	MT	48.5341	-109.7718
Herron Island	WA	47.2675	-122.832
Herscher	IL	41.0493	-88.1005
Hersey	MI	43.8513	-85.4419
Hershey	NE	41.1602	-100.9985
Hershey	PA	40.28	-76.6443
Hertford	NC	36.1768	-76.4666
Hesperia	CA	34.397	-117.3152
Hesperia	MI	43.5695	-86.0409
Hessen Cassel	IN	40.977	-85.0723
Hessmer	LA	31.0534	-92.1215
Hesston	KS	38.1401	-97.427
Hessville	OH	41.4031	-83.2431
Hester	LA	30.026	-90.7702
Hetland	SD	44.3772	-97.2347
Hettick	IL	39.3557	-90.0374
Hettinger	ND	46.0035	-102.6346
Heuvelton	NY	44.6164	-75.4
Hewitt	MN	46.324	-95.0902
Hewitt	NJ	41.1762	-74.3248
Hewitt	TX	31.4512	-97.1933
Hewitt	WI	44.6425	-90.1048
Hewlett	NY	40.642	-73.6944
Hewlett Bay Park	NY	40.6351	-73.6958
Hewlett Harbor	NY	40.6336	-73.6859
Hewlett Neck	NY	40.6248	-73.6971
Heyburn	ID	42.56	-113.7621
Heyworth	IL	40.3144	-88.9923
Hi-Nella	NJ	39.8365	-75.022
Hialeah	FL	25.8699	-80.3029
Hialeah Gardens	FL	25.8877	-80.3569
Hiawassee	GA	34.9462	-83.7463
Hiawatha	IA	42.0561	-91.6899
Hiawatha	KS	39.8517	-95.538
Hibbing	MN	47.3959	-92.9465
Hibernia	NJ	40.9446	-74.5009
Hickam Housing	HI	21.331	-157.9544
Hickman	CA	37.6193	-120.7512
Hickman	KY	36.5666	-89.184
Hickman	NE	40.625	-96.6296
Hickman	TN	36.1452	-85.9412
Hickory	KY	36.8174	-88.6479
Hickory	MS	32.3167	-89.0217
Hickory	NC	35.7401	-81.3218
Hickory	OK	34.5565	-96.8534
Hickory	PA	40.2957	-80.3051
Hickory Corners	MI	42.4344	-85.3859
Hickory Creek	TX	33.1109	-97.0347
Hickory Flat	MS	34.6159	-89.1914
Hickory Grove	SC	34.9785	-81.4181
Hickory Hill	KY	38.2877	-85.5679
Hickory Hills	IL	41.7248	-87.828
Hickory Hills	PA	41.0344	-75.8206
Hickory Ridge	AR	35.4028	-90.9945
Hickory Valley	TN	35.1549	-89.126
Hickox	GA	31.1451	-81.9949
Hicksville	NY	40.7641	-73.5248
Hicksville	OH	41.2944	-84.7647
Hico	TX	31.9851	-98.0284
Hico	WV	38.1166	-81.0107
Hidalgo	IL	39.1559	-88.1491
Hidalgo	TX	26.1089	-98.2462
Hidden Hills	CA	34.1637	-118.6612
Hidden Lake	CO	40.1052	-105.4776
Hidden Lake Colony	MT	48.5987	-112.6031
Hidden Lakes	OH	40.5479	-82.7632
Hidden Meadows	CA	33.2236	-117.1198
Hidden Springs	ID	43.7165	-116.2594
Hidden Valley	IN	39.1683	-84.845
Hidden Valley Lake	CA	38.8015	-122.5514
Hiddenite	NC	35.9077	-81.0811
Hide-A-Way Hills	OH	39.6545	-82.4655
Hide-A-Way Lake	MS	30.5786	-89.6386
Hideaway	TX	32.4947	-95.4565
Hideout	UT	40.646	-111.4058
Higbee	MO	39.3063	-92.5132
Higden	AR	35.5664	-92.2052
Higganum	CT	41.4907	-72.5578
Higgins	TX	36.121	-100.0274
Higginson	AR	35.1968	-91.7152
Higginsport	OH	38.7898	-83.967
Higginsville	MO	39.0657	-93.7268
Higgston	GA	32.2161	-82.4648
High Amana	IA	41.8011	-91.9419
High Bridge	KY	37.8319	-84.7044
High Bridge	NJ	40.6701	-74.8902
High Bridge	WA	47.7999	-122.0238
High Falls	NY	41.8255	-74.1203
High Forest	MN	43.8462	-92.548
High Hill	MO	38.8763	-91.3807
High Point	FL	28.5473	-82.5209
High Point	NC	35.9908	-79.9927
High Ridge	MO	38.4608	-90.5338
High Rolls	NM	32.9337	-105.8027
High Shoals	NC	35.39	-81.2021
High Springs	FL	29.7996	-82.5893
Highfield-Cascade	MD	39.7136	-77.4946
Highfill	AR	36.2744	-94.3239
Highgate Center	VT	44.9349	-73.0385
Highgate Springs	VT	44.9783	-73.1056
Highgrove	CA	34.0106	-117.3098
Highland	AR	36.2694	-91.5198
Highland	CA	34.1135	-117.1657
Highland	FL	27.9635	-81.8786
Highland	IL	38.7698	-89.6861
Highland	IN	41.5466	-87.4576
Highland	KS	39.8604	-95.2653
Highland	MD	39.1872	-76.9567
Highland	NY	41.7215	-73.9621
Highland	OH	39.3439	-83.6001
Highland	TX	33.0897	-97.0615
Highland	UT	40.4276	-111.7956
Highland	WI	43.0475	-90.3801
Highland Acres	DE	39.1163	-75.5183
Highland Beach	FL	26.4116	-80.0644
Highland Beach	MD	38.9311	-76.467
Highland Falls	NY	41.3646	-73.9689
Highland Haven	TX	30.6071	-98.3952
Highland Heights	KY	39.0355	-84.4566
Highland Heights	OH	41.5518	-81.4691
Highland Hills	OH	41.4497	-81.5191
Highland Holiday	OH	39.1967	-83.4656
Highland Lake	AL	33.8946	-86.4226
Highland Lakes	AL	33.3976	-86.6479
Highland Lakes	NJ	41.1706	-74.4632
Highland Meadows	NM	34.9386	-107.1665
Highland Park	FL	27.8621	-81.5664
Highland Park	IL	42.1824	-87.8108
Highland Park	MI	42.4052	-83.0977
Highland Park	NJ	40.5008	-74.4279
Highland Park	PA	40.6217	-77.5706
Highland Park	TX	32.8311	-96.8012
Highland Springs	VA	37.5517	-77.3279
Highland-on-the-Lake	NY	42.7017	-78.9824
Highlands	CA	37.52	-122.3459
Highlands	NC	35.0538	-83.1976
Highlands	NJ	40.4042	-73.9882
Highlands	TX	29.8129	-95.0578
Highlands Ranch	CO	39.5408	-104.9711
Highlandville	MO	36.9395	-93.2826
Highmore	SD	44.5214	-99.4393
Highpoint	OH	39.2892	-84.3471
Highspire	PA	40.2086	-76.7855
Hightstown	NJ	40.2685	-74.5258
Hightsville	NC	34.2694	-77.9375
Highwood	IL	42.206	-87.8129
Highwood	MT	47.5992	-110.7696
Hiko	NV	37.6452	-115.1891
Hilbert	WI	44.1415	-88.1611
Hilda	SC	33.2805	-81.2447
Hildale	UT	37.0154	-112.9998
Hildebran	NC	35.7182	-81.421
Hildreth	NE	40.3378	-99.0458
Hilger	MT	47.2557	-109.3572
Hilham	TN	36.41	-85.4421
Hill	KS	39.3687	-99.8405
Hill	MN	46.9852	-93.595
Hill	SD	43.9318	-103.5687
Hill 'n Dale	FL	28.5138	-82.2909
Hill Country	TX	29.582	-98.4857
Hill View Heights	WY	43.8146	-104.1507
Hillandale	MD	39.0263	-76.9752
Hillburn	NY	41.1272	-74.1705
Hillcrest	CA	35.379	-118.9579
Hillcrest	IL	41.9668	-89.0626
Hillcrest	NY	41.1298	-74.035
Hillcrest	TX	29.3921	-95.2226
Hillcrest Colony	SD	44.9425	-97.6672
Hillcrest Heights	FL	27.8249	-81.5362
Hillcrest Heights	MD	38.8365	-76.9706
Hilldale	PA	41.2869	-75.8361
Hilldale Colony	MT	48.8035	-109.7832
Hiller	PA	40.0078	-79.91
Hilliard	FL	30.6866	-81.9212
Hilliard	OH	40.0347	-83.1578
Hillisburg	IN	40.2862	-86.3399
Hillman	MI	45.0668	-83.8937
Hillman	MN	46.0063	-93.8886
Hillrose	CO	40.3245	-103.5222
Hills	IA	41.5566	-91.5363
Hills	MN	43.5276	-96.3593
Hills and Dales	KY	38.3002	-85.624
Hills and Dales	OH	40.8291	-81.444
Hillsboro	AL	34.6426	-87.1785
Hillsboro	IA	40.8372	-91.7113
Hillsboro	IL	39.1762	-89.4729
Hillsboro	IN	40.1088	-87.1576
Hillsboro	KS	38.3527	-97.1996
Hillsboro	MD	38.917	-75.9418
Hillsboro	MO	38.233	-90.5672
Hillsboro	MS	32.4507	-89.4865
Hillsboro	ND	47.403	-97.0635
Hillsboro	NM	32.9218	-107.5772
Hillsboro	OH	39.2123	-83.6112
Hillsboro	OR	45.5268	-122.9354
Hillsboro	TN	35.4044	-85.9541
Hillsboro	TX	32.009	-97.1145
Hillsboro	VA	39.1998	-77.7226
Hillsboro	WI	43.6565	-90.3344
Hillsboro	WV	38.1384	-80.2107
Hillsboro Beach	FL	26.2785	-80.0795
Hillsboro Pines	FL	26.3251	-80.1921
Hillsborough	CA	37.5572	-122.3585
Hillsborough	NC	36.0779	-79.098
Hillsborough	NH	43.1156	-71.8968
Hillsborough	NJ	40.5081	-74.6529
Hillsdale	IL	41.6069	-90.1728
Hillsdale	IN	39.7846	-87.3918
Hillsdale	KS	38.6614	-94.8569
Hillsdale	MI	41.9275	-84.6375
Hillsdale	MO	38.6858	-90.2869
Hillsdale	NJ	41.0071	-74.0451
Hillsdale	OK	36.5632	-97.9927
Hillsdale	WY	41.208	-104.4744
Hillside	IL	41.8675	-87.9018
Hillside	NY	41.919	-74.0337
Hillside Acres	TX	27.6762	-99.1777
Hillside Colony	MT	48.9789	-112.0704
Hillside Colony	SD	44.7383	-98.0473
Hillside Lake	NY	41.6158	-73.797
Hillsview	SD	45.662	-99.5607
Hillsville	PA	41.0118	-80.4973
Hillsville	VA	36.7616	-80.7367
Hilltop	GA	33.1082	-84.4371
Hilltop	MN	45.0536	-93.2501
Hilltop	OH	41.1626	-80.7408
Hilltop	SC	34.9755	-81.9585
Hilltop	TX	28.6938	-99.1761
Hilltop	WV	37.9392	-81.1527
Hilltop Lakes	TX	31.0636	-96.1905
Hilltown	VA	36.729	-80.9822
Hillview	IL	39.4496	-90.5386
Hillview	KY	38.062	-85.6965
Hilmar-Irwin	CA	37.4045	-120.8504
Hilo	HI	19.6887	-155.0829
Hilshire	TX	29.7909	-95.4885
Hilton	NY	43.29	-77.7926
Hilton Head Island	SC	32.1903	-80.7384
Hiltonia	GA	32.8833	-81.6615
Hiltons	VA	36.6549	-82.4678
Hinckley	IL	41.7714	-88.6404
Hinckley	MN	46.013	-92.9127
Hinckley	UT	39.3336	-112.6735
Hindman	KY	37.335	-82.9819
Hindsboro	IL	39.6848	-88.1347
Hindsville	AR	36.1477	-93.8649
Hines	OR	43.5574	-119.082
Hinesburg	VT	44.3331	-73.1092
Hinesville	GA	31.8267	-81.6158
Hingham	MA	42.2331	-70.8895
Hingham	MT	48.5554	-110.4213
Hingham	WI	43.6543	-87.9106
Hinkletown	PA	40.1452	-76.1208
Hinkleville	WV	38.9239	-80.2635
Hinsdale	IL	41.8007	-87.9282
Hinsdale	MT	48.4048	-107.0869
Hinsdale	NH	42.7921	-72.4879
Hinton	IA	42.6228	-96.2982
Hinton	OK	35.4932	-98.3547
Hinton	WV	37.6746	-80.8811
Hiouchi	CA	41.7937	-124.0661
Hiram	GA	33.8908	-84.7505
Hiram	OH	41.3115	-81.1429
Hiseville	KY	37.1001	-85.8154
Hissop	AL	32.8906	-86.1296
Hitchcock	OK	35.9677	-98.3497
Hitchcock	SD	44.6294	-98.4082
Hitchcock	TX	29.2826	-95.0076
Hitchita	OK	35.5198	-95.7517
Hitterdal	MN	46.9786	-96.2585
Hiwassee	VA	36.9719	-80.6949
Hixton	WI	44.3831	-91.0148
Ho-Ho-Kus	NJ	40.9995	-74.0966
Hoagland	IN	40.952	-84.9955
Hoback	WY	43.3076	-110.7449
Hobart	IN	41.5135	-87.2764
Hobart	NY	42.3722	-74.6685
Hobart	OK	35.0246	-99.0876
Hobart	WA	47.4118	-122.0053
Hobart	WI	44.4954	-88.1556
Hobart Bay	AK	57.4178	-133.3066
Hobble Creek	UT	40.1917	-111.4967
Hobbs	IN	40.285	-85.9527
Hobbs	NM	32.7291	-103.1608
Hobe Sound	FL	27.0727	-80.1424
Hoberg	MO	37.0682	-93.8493
Hobgood	NC	36.0267	-77.394
Hoboken	GA	31.1805	-82.1309
Hoboken	NJ	40.7453	-74.0279
Hobson	AL	31.4887	-88.1509
Hobson	MT	46.9994	-109.8733
Hobucken	NC	35.2518	-76.5731
Hochatown	OK	34.1657	-94.7716
Hockessin	DE	39.7839	-75.6807
Hockingport	OH	39.1936	-81.7421
Hockinson	WA	45.7302	-122.4833
Hodge	LA	32.27	-92.7297
Hodgen	OK	34.8404	-94.6339
Hodgenville	KY	37.5634	-85.7312
Hodges	AL	34.3342	-87.9232
Hodges	SC	34.2888	-82.25
Hodgkins	IL	41.7661	-87.8619
Hoehne	CO	37.2814	-104.3891
Hoffman	IL	38.5405	-89.2643
Hoffman	MN	45.8344	-95.7874
Hoffman	NC	35.0313	-79.5491
Hoffman	OK	35.4888	-95.8447
Hoffman Estates	IL	42.0652	-88.153
Hoffman Lake	IN	41.2749	-85.9906
Hogans Corner	WA	47.0415	-124.1617
Hogansville	GA	33.167	-84.9028
Hogeland	MT	48.8547	-108.6624
Hohenwald	TN	35.5515	-87.5539
Hoisington	KS	38.5181	-98.7774
Hokah	MN	43.7601	-91.3494
Hokendauqua	PA	40.6585	-75.4952
Hokes Bluff	AL	33.9897	-85.8629
Holbrook	AZ	34.9046	-110.1672
Holbrook	MA	42.1403	-70.9979
Holbrook	NE	40.3047	-100.01
Holbrook	NY	40.7944	-73.07
Holcomb	IL	42.0645	-89.097
Holcomb	KS	37.986	-100.9936
Holcomb	MO	36.4013	-90.0248
Holcomb	MS	33.7642	-89.9732
Holcombe	WI	45.2223	-91.1206
Holden	MO	38.7135	-93.9894
Holden	UT	39.1001	-112.2704
Holden	WV	37.8194	-82.0812
Holden Beach	NC	33.912	-78.3208
Holden Heights	FL	28.5195	-81.4002
Holden Lakes	FL	28.4986	-81.3846
Holdenville	OK	35.0835	-96.4014
Holdingford	MN	45.7303	-94.4714
Holdrege	NE	40.4394	-99.377
Holgate	OH	41.2493	-84.1292
Holiday	FL	28.1862	-82.7426
Holiday	OH	41.6213	-84.5405
Holiday Beach	TX	28.1671	-97.008
Holiday City South	NJ	39.9541	-74.2373
Holiday City-Berkeley	NJ	39.9628	-74.2796
Holiday Heights	NJ	39.9396	-74.2572
Holiday Hills	IL	42.2959	-88.2288
Holiday Island	AR	36.4842	-93.7368
Holiday Lake	IA	41.818	-92.4535
Holiday Lakes	OH	41.0951	-82.7328
Holiday Lakes	TX	29.2072	-95.5153
Holiday Pocono	PA	41.0308	-75.6107
Holiday Shores	IL	38.9271	-89.9389
Holiday Valley	OH	39.8536	-83.962
Holiday Woods	IN	41.6232	-85.0715
Holladay	TN	35.8719	-88.1449
Holladay	UT	40.6599	-111.8227
Holland	AR	35.166	-92.277
Holland	IA	42.4001	-92.7988
Holland	IN	38.246	-87.0383
Holland	MA	42.0511	-72.1528
Holland	MI	42.7681	-86.0986
Holland	MN	44.0902	-96.1989
Holland	MO	36.057	-89.8705
Holland	NY	42.6375	-78.5518
Holland	OH	41.6193	-83.7082
Holland	TX	30.8883	-97.4014
Holland Patent	NY	43.2411	-75.2566
Hollandale	MN	43.7598	-93.2056
Hollandale	MS	33.1761	-90.8529
Hollandale	WI	42.875	-89.9335
Hollansburg	OH	39.9985	-84.793
Hollenberg	KS	39.9811	-96.9919
Holley	FL	30.4529	-86.9043
Holley	NY	43.2247	-78.0292
Holley	OR	44.349	-122.7856
Holliday	MO	39.4919	-92.1343
Holliday	TX	33.8144	-98.6896
Hollidaysburg	PA	40.4311	-78.393
Hollins	AL	33.1218	-86.127
Hollins	VA	37.344	-79.9522
Hollis	AK	55.5155	-132.7019
Hollis	OK	34.6897	-99.9153
Hollis Crossroads	AL	33.5313	-85.6529
Hollister	CA	36.8556	-121.3986
Hollister	ID	42.3529	-114.5838
Hollister	MO	36.6072	-93.232
Hollister	NC	36.2583	-77.9357
Hollister	OK	34.3409	-98.8711
Holloman AFB	NM	32.846	-106.0959
Hollow Creek	KY	38.1526	-85.6245
Hollow Rock	TN	36.0353	-88.2692
Holloway	MN	45.2431	-95.9068
Holloway	OH	40.1618	-81.1309
Hollowayville	IL	41.3648	-89.2951
Holly	CO	38.0556	-102.1246
Holly	MI	42.7988	-83.623
Holly Grove	AR	34.6015	-91.2003
Holly Hill	FL	29.2456	-81.047
Holly Hill	SC	33.3244	-80.4131
Holly Hills	CO	39.6677	-104.9216
Holly Lake Ranch	TX	32.7132	-95.1994
Holly Pond	AL	34.1677	-86.6121
Holly Ridge	NC	34.4935	-77.5631
Holly Springs	GA	34.1672	-84.4845
Holly Springs	MS	34.778	-89.4458
Holly Springs	NC	35.6533	-78.8408
Hollygrove	WV	38.1911	-81.3937
Hollymead	VA	38.1214	-78.4365
Hollyvilla	KY	38.0928	-85.7481
Hollywood	AL	34.7173	-85.9656
Hollywood	FL	26.031	-80.1646
Hollywood	MO	36.0515	-90.186
Hollywood	SC	32.7513	-80.2019
Hollywood Park	TX	29.5992	-98.4855
Holmen	WI	43.9709	-91.2659
Holmes Beach	FL	27.5106	-82.7155
Holmesville	NE	40.2014	-96.6589
Holmesville	OH	40.6286	-81.9233
Holstein	IA	42.4871	-95.5429
Holstein	NE	40.4652	-98.651
Holt	AL	33.2297	-87.4829
Holt	MI	42.6421	-84.5308
Holt	MN	48.2929	-96.1945
Holt	MO	39.4542	-94.3385
Holters Crossing	PA	40.972	-77.7241
Holton	IN	39.0752	-85.3847
Holton	KS	39.4699	-95.7326
Holts Summit	MO	38.6473	-92.113
Holtsville	NY	40.8124	-73.0447
Holtville	AL	32.6303	-86.328
Holtville	CA	32.8138	-115.3783
Holualoa	HI	19.6686	-155.9187
Holy Cross	AK	62.1851	-159.8588
Holy Cross	IA	42.6011	-90.9962
Holyoke	CO	40.5821	-102.2972
Holyoke	MA	42.2117	-72.6424
Holyrood	KS	38.5877	-98.4107
Homa Hills	WY	42.99	-106.385
Home	KS	39.841	-96.5194
Home	WA	47.2747	-122.7901
Home Garden	CA	36.3028	-119.6371
Home Gardens	CA	33.8783	-117.5115
Homeacre-Lyndora	PA	40.8721	-79.9211
Homecroft	IN	39.6696	-86.1312
Homedale	ID	43.6159	-116.939
Homeland	CA	33.7459	-117.1132
Homeland	FL	27.8181	-81.827
Homeland	GA	30.8601	-82.0208
Homeland Park	SC	34.4642	-82.6588
Homer	AK	59.6475	-151.5131
Homer	GA	34.338	-83.4948
Homer	IL	40.033	-87.9578
Homer	IN	39.5784	-85.5774
Homer	LA	32.7938	-93.0591
Homer	MI	42.1464	-84.8097
Homer	MN	44.0072	-91.5609
Homer	NE	42.3225	-96.4912
Homer	NY	42.6372	-76.1854
Homer	PA	40.5407	-79.1599
Homer C Jones	NM	35.3078	-108.0966
Homer Glen	IL	41.6052	-87.9524
Homerville	GA	31.0382	-82.7421
Homestead	FL	25.4663	-80.443
Homestead	IA	41.7612	-91.8711
Homestead	MO	39.3632	-94.2005
Homestead	MT	48.4202	-104.5369
Homestead	NM	34.1455	-107.8782
Homestead	OK	36.15	-98.397
Homestead	PA	40.4073	-79.9099
Homestead Base	FL	25.4933	-80.3902
Homestead Meadows North	TX	31.8483	-106.1707
Homestead Meadows South	TX	31.811	-106.1643
Homestead Valley	CA	34.273	-116.4145
Homestown	MO	36.3318	-89.8242
Hometown	IL	41.7312	-87.7311
Hometown	PA	40.8216	-75.9866
Hometown	WV	38.5288	-81.8552
Homewood	AL	33.4586	-86.8097
Homewood	IL	41.5594	-87.662
Homewood	PA	40.8133	-80.3294
Homewood	SC	33.8901	-79.0505
Homewood Canyon	CA	35.89	-117.3864
Homewood at Martinsburg	PA	40.3045	-78.3324
Homeworth	OH	40.8361	-81.0651
Hominy	OK	36.4219	-96.393
Homosassa	FL	28.7849	-82.6076
Homosassa Springs	FL	28.8093	-82.5408
Honaker	VA	37.0156	-81.9685
Honalo	HI	19.581	-155.8984
Honaunau-Napoopoo	HI	19.4725	-155.8415
Honcut	CA	39.3326	-121.5388
Hondah	AZ	34.0943	-109.9344
Hondo	TX	29.3542	-99.1618
Honduras	PR	18.1412	-66.2005
Honea Path	SC	34.4476	-82.395
Honeoye	NY	42.7886	-77.5125
Honeoye Falls	NY	42.9547	-77.5911
Honesdale	PA	41.5757	-75.2508
Honey Brook	PA	40.0936	-75.9107
Honey Grove	TX	33.5881	-95.9086
Honey Hill	OK	35.7647	-94.5749
Honeygo	MD	39.405	-76.43
Honeyville	UT	41.6361	-112.0857
Honokaa	HI	20.0776	-155.4644
Honomu	HI	19.8701	-155.1099
Honor	MI	44.6664	-86.0194
Hood	CA	38.3693	-121.5155
Hood River	OR	45.7091	-121.526
Hoodsport	WA	47.402	-123.1541
Hooker	OK	36.8613	-101.2162
Hookerton	NC	35.423	-77.5894
Hooks	TX	33.4707	-94.2865
Hooksett	NH	43.0935	-71.4571
Hookstown	PA	40.5989	-80.4737
Hoonah	AK	58.122	-135.4315
Hoopa	CA	41.0796	-123.6977
Hooper	CO	37.746	-105.8777
Hooper	NE	41.6114	-96.5492
Hooper	UT	41.1626	-112.342
Hooper Bay	AK	61.5092	-166.1115
Hoopers Creek	NC	35.4449	-82.4356
Hoopeston	IL	40.4608	-87.6636
Hoople	ND	48.5358	-97.6389
Hooppole	IL	41.5218	-89.914
Hoosick Falls	NY	42.9009	-73.35
Hoot Owl	OK	36.36	-95.1214
Hooven	OH	39.1822	-84.7699
Hoover	AL	33.379	-86.8089
Hooverson Heights	WV	40.3154	-80.5812
Hooversville	PA	40.1505	-78.9133
Hop Bottom	PA	41.7037	-75.7657
Hopatcong	NJ	40.9516	-74.6624
Hope	AK	60.8861	-149.633
Hope	AR	33.6682	-93.5889
Hope	ID	48.2504	-116.3046
Hope	IN	39.2993	-85.766
Hope	KS	38.6912	-97.0765
Hope	ND	47.3244	-97.7192
Hope	NJ	40.9121	-74.9589
Hope	NM	32.8174	-104.7369
Hope Mills	NC	34.97	-78.9606
Hope Valley	RI	41.5141	-71.7206
Hopedale	IL	40.4234	-89.4223
Hopedale	MA	42.1269	-71.5403
Hopedale	OH	40.3267	-80.8956
Hopeland	PA	40.2288	-76.2624
Hopelawn	NJ	40.5286	-74.2936
Hopeton	OK	36.6882	-98.662
Hopewell	IL	40.9842	-89.4571
Hopewell	NJ	40.3893	-74.7638
Hopewell	PA	40.1352	-78.2657
Hopewell	TN	35.2388	-84.9139
Hopewell	VA	37.291	-77.2989
Hopewell Junction	NY	41.5802	-73.8116
Hopkins	MI	42.6251	-85.7633
Hopkins	MN	44.9251	-93.4045
Hopkins	MO	40.5512	-94.817
Hopkins	SC	33.9002	-80.8568
Hopkins Park	IL	41.069	-87.606
Hopkinsville	KY	36.8393	-87.4735
Hopkinton	IA	42.3429	-91.249
Hopkinton	MA	42.2256	-71.5241
Hopkinton	RI	41.4669	-71.7811
Hopland	CA	38.9688	-123.1169
Hopwood	PA	39.8773	-79.7017
Hoquiam	WA	46.9772	-123.9097
Horace	KS	38.4768	-101.7905
Horace	ND	46.757	-96.9113
Horatio	AR	33.9427	-94.3562
Hordville	NE	41.0794	-97.8903
Horicon	WI	43.445	-88.6403
Horine	MO	38.2688	-90.4321
Horizon	TX	31.6796	-106.1911
Horizon Colony	MT	48.7167	-112.2276
Horizon West	FL	28.4402	-81.6134
Hormigueros	PR	18.1436	-67.1206
Horn Hill	AL	31.2381	-86.3252
Horn Lake	MS	34.9521	-90.0492
Hornbeak	TN	36.3351	-89.2983
Hornbeck	LA	31.326	-93.3958
Hornbrook	CA	41.9045	-122.5583
Hornell	NY	42.333	-77.6632
Hornersville	MO	36.0402	-90.1164
Hornick	IA	42.229	-96.0965
Hornitos	CA	37.5025	-120.2389
Hornsby	TN	35.2287	-88.8296
Hornsby Bend	TX	30.2399	-97.5902
Horntown	OK	35.0836	-96.2376
Horntown	VA	37.9661	-75.457
Horse Cave	KY	37.1698	-85.9172
Horse Creek	SD	43.533	-100.7419
Horse Pasture	VA	36.6322	-79.9523
Horse Shoe	NC	35.3324	-82.5627
Horseheads	NY	42.1686	-76.8297
Horseheads North	NY	42.1966	-76.8047
Horseshoe Bay	TX	30.5408	-98.3806
Horseshoe Beach	FL	29.4436	-83.2884
Horseshoe Bend	AR	36.2187	-91.7383
Horseshoe Bend	ID	43.9161	-116.1992
Horseshoe Bend	TX	32.579	-97.8852
Horseshoe Lake	AR	34.9138	-90.3077
Horsham	PA	40.1825	-75.1387
Hortense	GA	31.329	-81.954
Horton	KS	39.6638	-95.5325
Horton Bay	MI	45.2812	-85.0747
Hortonville	IN	40.0889	-86.1564
Hortonville	NY	41.7661	-75.022
Hortonville	WI	44.3358	-88.6366
Hoschton	GA	34.0859	-83.7622
Hosford	FL	30.4034	-84.8081
Hoskins	NE	42.1126	-97.3044
Hosmer	SD	45.5788	-99.4736
Hospers	IA	43.0719	-95.9037
Hosston	LA	32.8861	-93.8827
Hostetter	PA	40.264	-79.3978
Hot Springs	AR	34.6581	-92.9686
Hot Springs	MT	47.6092	-114.6704
Hot Springs	NC	35.8936	-82.8294
Hot Springs	SD	43.4195	-103.4651
Hot Springs	VA	38.0013	-79.8239
Hot Springs Landing	NM	33.2047	-107.21
Hot Sulphur Springs	CO	40.0749	-106.1032
Hotchkiss	CO	38.799	-107.7134
Hotevilla-Bacavi	AZ	35.9207	-110.6407
Houck	AZ	35.2693	-109.2234
Hough	OK	36.872	-101.5747
Houghton	IA	40.7837	-91.61
Houghton	MI	47.1118	-88.5672
Houghton	NY	42.4283	-78.1726
Houghton Lake	MI	44.3011	-84.7499
Houlton	ME	46.1214	-67.8322
Houlton	WI	45.0659	-92.7885
Houma	LA	29.5787	-90.708
Housatonic	MA	42.2412	-73.3562
House	NM	34.6495	-103.9038
Houserville	PA	40.8266	-77.8227
Houston	AK	61.6153	-149.8006
Houston	AR	35.0349	-92.6945
Houston	DE	38.9173	-75.5039
Houston	MN	43.7566	-91.5727
Houston	MO	37.3209	-91.9612
Houston	MS	33.8962	-89.0035
Houston	PA	40.2495	-80.2111
Houston	TX	29.7857	-95.3888
Houston Acres	KY	38.2148	-85.6145
Houston Lake	MO	39.1901	-94.6202
Houstonia	MO	38.8994	-93.3594
Houtzdale	PA	40.8251	-78.351
Hoven	SD	45.2416	-99.7775
Howard	CO	38.4098	-105.8424
Howard	GA	32.6041	-84.3791
Howard	KS	37.4694	-96.263
Howard	MI	43.3933	-85.4661
Howard	OH	40.4093	-82.3274
Howard	PA	41.0114	-77.6573
Howard	SD	44.0117	-97.5246
Howard	WI	44.5686	-88.0717
Howard City (Boelus)	NE	41.0754	-98.7153
Howard Lake	MN	45.054	-94.061
Howards Grove	WI	43.8297	-87.8203
Howardville	MO	36.5684	-89.5971
Howardwick	TX	35.0348	-100.9078
Howe	IN	41.7228	-85.4255
Howe	OK	34.9496	-94.6403
Howe	TX	33.5075	-96.6155
Howell	MI	42.6081	-83.9343
Howell	UT	41.7787	-112.448
Howells	NE	41.7242	-97.0046
Howey-in-the-Hills	FL	28.7044	-81.784
Howland	ME	45.2696	-68.6581
Howland Center	OH	41.2483	-80.7444
Hoxie	AR	36.036	-90.9736
Hoxie	KS	39.3558	-100.4398
Hoyleton	IL	38.4457	-89.2721
Hoyt	KS	39.2494	-95.7079
Hoyt	OK	35.2648	-95.3012
Hoyt Lakes	MN	47.5716	-92.1083
Hoytsville	UT	40.8758	-111.3847
Hoytville	OH	41.1904	-83.7849
Huachuca	AZ	31.6308	-110.3422
Hubbard	IA	42.3058	-93.3017
Hubbard	MN	46.8375	-95.009
Hubbard	NE	42.3859	-96.591
Hubbard	OH	41.1581	-80.5647
Hubbard	OR	45.1815	-122.8083
Hubbard	TX	31.8468	-96.8
Hubbard Lake	MI	44.8209	-83.5548
Hubbardston	MI	43.0945	-84.8428
Hubbell	MI	47.1768	-88.4323
Hubbell	NE	40.0087	-97.497
Huber Heights	OH	39.8589	-84.1129
Huber Ridge	OH	40.0916	-82.9175
Hublersburg	PA	40.9609	-77.6091
Huckabay	TX	32.3489	-98.2918
Hudson	CO	40.0917	-104.5937
Hudson	FL	28.3592	-82.6897
Hudson	IA	42.4349	-92.4513
Hudson	IL	40.6054	-88.989
Hudson	IN	41.5318	-85.084
Hudson	KS	38.1049	-98.6607
Hudson	MA	42.3921	-71.5649
Hudson	MI	41.8565	-84.3457
Hudson	NC	35.8477	-81.4867
Hudson	NH	42.7638	-71.432
Hudson	NY	42.2519	-73.786
Hudson	OH	41.2392	-81.4416
Hudson	PA	41.2772	-75.8312
Hudson	SD	43.1301	-96.4556
Hudson	TX	31.3192	-94.7847
Hudson	WI	44.9639	-92.7303
Hudson	WY	42.9027	-108.582
Hudson Bend	TX	30.4147	-97.9273
Hudson Crossroads	VA	38.7942	-78.7268
Hudson Falls	NY	43.3047	-73.5816
Hudson Lake	IN	41.7115	-86.5507
Hudson Oaks	TX	32.7509	-97.7002
Hudsonville	MI	42.8634	-85.8622
Huetter	ID	47.7035	-116.8508
Huey	IL	38.6053	-89.29
Hueytown	AL	33.4086	-87.0166
Hughes	AK	66.0452	-154.2376
Hughes	AR	34.9481	-90.4714
Hughes Springs	TX	32.9987	-94.6311
Hughestown	PA	41.3289	-75.77
Hughesville	MD	38.5374	-76.7728
Hughesville	MO	38.8369	-93.2952
Hughesville	PA	41.239	-76.7254
Hughson	CA	37.6021	-120.866
Hugo	CO	39.1362	-103.4731
Hugo	MN	45.1642	-92.9601
Hugo	OK	34.0116	-95.5122
Hugoton	KS	37.1745	-101.3447
Huguley	AL	32.8431	-85.2396
Hulbert	OK	35.9317	-95.1455
Hulett	WY	44.683	-104.5981
Hull	GA	34.0176	-83.2936
Hull	IA	43.1895	-96.1341
Hull	IL	39.7108	-91.2008
Hull	MA	42.3402	-70.8833
Hull	TX	30.1472	-94.6426
Hulmeville	PA	40.1433	-74.9069
Humacao	PR	18.1518	-65.8206
Humansville	MO	37.7951	-93.577
Humbird	WI	44.5313	-90.8792
Humble	TX	29.9882	-95.2644
Humboldt	IA	42.7229	-94.225
Humboldt	IL	39.6047	-88.3201
Humboldt	KS	37.8124	-95.4361
Humboldt	MN	48.9215	-97.0946
Humboldt	NE	40.1658	-95.9443
Humboldt	SD	43.6449	-97.0745
Humboldt	TN	35.8274	-88.9045
Humboldt Hill	CA	40.7223	-124.1974
Humboldt River Ranch	NV	40.4318	-118.2719
Hume	IL	39.7981	-87.8685
Hume	MO	38.0904	-94.5832
Humeston	IA	40.8607	-93.4973
Hummels Wharf	PA	40.8312	-76.8423
Hummelstown	PA	40.2653	-76.7129
Humnoke	AR	34.5422	-91.7597
Humphrey	AR	34.4224	-91.7025
Humphrey	NE	41.6885	-97.4851
Humphreys	MO	40.1233	-93.3217
Humptulips	WA	47.2337	-123.9805
Hundred	WV	39.6836	-80.4576
Hungerford	TX	29.4067	-96.0905
Hungry Horse	MT	48.3838	-114.0649
Hunker	PA	40.204	-79.6155
Hunnewell	KS	37.0041	-97.4076
Hunnewell	MO	39.668	-91.8589
Hunt	NY	42.5476	-77.9912
Hunter	AR	35.0546	-91.1229
Hunter	KS	39.235	-98.3961
Hunter	MO	36.8819	-90.8479
Hunter	ND	47.1901	-97.2138
Hunter	NY	42.2105	-74.2154
Hunter	OH	39.494	-84.2851
Hunter	OK	36.564	-97.6625
Hunter	TN	36.4019	-82.1506
Hunter Creek	AZ	34.307	-111.0165
Hunters Creek	FL	28.3598	-81.437
Hunters Creek	TX	29.7727	-95.4981
Hunters Hollow	KY	38.0784	-85.6933
Hunterstown	PA	39.8848	-77.155
Huntersville	NC	35.4068	-80.8687
Huntersville	WV	38.186	-80.0152
Huntertown	IN	41.2173	-85.1614
Hunting Valley	OH	41.4844	-81.4128
Huntingburg	IN	38.3009	-86.9619
Huntingdon	PA	40.4982	-78.0073
Huntingdon	TN	36.0061	-88.4172
Huntington	AR	35.0817	-94.2663
Huntington	IN	40.8808	-85.5055
Huntington	MA	42.2438	-72.8918
Huntington	NY	40.8754	-73.4058
Huntington	OR	44.3501	-117.2668
Huntington	TX	31.2803	-94.5766
Huntington	UT	39.3301	-110.9628
Huntington	VA	38.7913	-77.0735
Huntington	VT	44.3264	-72.9894
Huntington	WV	38.4107	-82.4347
Huntington Bay	NY	40.9036	-73.4121
Huntington Beach	CA	33.698	-118.0038
Huntington Center	VT	44.289	-72.9692
Huntington Park	CA	33.9792	-118.2174
Huntington Station	NY	40.8445	-73.4048
Huntington Woods	MI	42.4819	-83.1681
Huntingtown	MD	38.6123	-76.6215
Huntland	TN	35.0579	-86.2689
Huntleigh	MO	38.6131	-90.4091
Huntley	IL	42.1608	-88.4355
Huntley	MT	45.9001	-108.3044
Huntley	NE	40.2105	-99.2901
Huntley	WY	41.9316	-104.144
Hunts Point	WA	47.643	-122.2292
Huntsdale	MO	38.912	-92.4786
Huntsville	AL	34.6977	-86.6767
Huntsville	AR	36.0987	-93.7332
Huntsville	MO	39.4364	-92.5438
Huntsville	OH	40.4423	-83.8045
Huntsville	TN	36.4177	-84.5098
Huntsville	TX	30.7005	-95.5549
Huntsville	UT	41.2598	-111.7713
Hurdland	MO	40.1484	-92.3026
Hurdsfield	ND	47.4472	-99.9304
Hurlburt Field	FL	30.4264	-86.7193
Hurley	MO	36.9306	-93.4992
Hurley	MS	30.6627	-88.4987
Hurley	NM	32.6985	-108.1311
Hurley	NY	41.9102	-74.0622
Hurley	SD	43.2793	-97.0894
Hurley	WI	46.4443	-90.2113
Hurleyville	NY	41.7419	-74.6754
Hurlock	MD	38.6257	-75.8672
Huron	CA	36.2042	-120.0953
Huron	IN	38.721	-86.6709
Huron	KS	39.6382	-95.3512
Huron	OH	41.3976	-82.5626
Huron	SD	44.3623	-98.2096
Huron	TN	35.5935	-88.536
Huron Colony	SD	44.5634	-98.2055
Hurontown	MI	47.1091	-88.5741
Hurricane	UT	37.1485	-113.3589
Hurricane	WV	38.4275	-82.0181
Hurst	IL	37.837	-89.1474
Hurst	TX	32.8366	-97.1806
Hurstbourne	KY	38.2394	-85.5914
Hurstbourne Acres	KY	38.2202	-85.5907
Hurt	VA	37.0964	-79.3033
Hurtsboro	AL	32.2401	-85.4147
Huslia	AK	65.7055	-156.311
Huson	MT	47.0332	-114.3408
Hustisford	WI	43.3427	-88.6035
Hustler	WI	43.8773	-90.2658
Hustontown	PA	40.0483	-78.0274
Hustonville	KY	37.4799	-84.8141
Hutchins	IA	43.0878	-93.8866
Hutchins	TX	32.6434	-96.7098
Hutchinson	KS	38.0673	-97.9095
Hutchinson	MN	44.8854	-94.3769
Hutchinson	NJ	40.7792	-75.12
Hutchinson Island South	FL	27.3053	-80.2202
Hutchison	VA	38.9637	-77.4109
Hutsonville	IL	39.1096	-87.6647
Hutterville Colony	SD	45.2663	-98.2115
Huttig	AR	33.0403	-92.1797
Hutto	TX	30.5416	-97.5442
Hutton	MD	39.4145	-79.48
Huttonsville	WV	38.7138	-79.9766
Huxley	IA	41.8966	-93.592
Huxley	TX	31.7309	-93.8733
Hyampom	CA	40.6262	-123.4688
Hyannis	NE	42.0005	-101.7622
Hyattsville	MD	38.9612	-76.9549
Hyattville	WY	44.2498	-107.615
Hybla Valley	VA	38.7462	-77.0796
Hydaburg	AK	55.2058	-132.8204
Hyde	PA	41.007	-78.4678
Hyde Park	NM	35.7112	-105.8866
Hyde Park	NY	41.7836	-73.9347
Hyde Park	PA	40.3758	-75.9241
Hyde Park	UT	41.8011	-111.8099
Hyde Park	VT	44.5991	-72.6084
Hyden	KY	37.1568	-83.3758
Hyder	AK	55.9815	-130.0382
Hydesville	CA	40.5579	-124.0823
Hydetown	PA	41.6516	-79.7241
Hydro	OK	35.5481	-98.5801
Hymera	IN	39.1859	-87.2989
Hyndman	PA	39.8209	-78.7215
Hyner	PA	41.3375	-77.6418
Hypericum	CA	36.2562	-119.2169
Hypoluxo	FL	26.5673	-80.0518
Hyrum	UT	41.6328	-111.8455
Hysham	MT	46.2909	-107.2305
Hytop	AL	34.8966	-86.0892
IXL	OK	35.5288	-96.3854
Iaeger	WV	37.4601	-81.8185
Iago	TX	29.2712	-95.9618
Iantha	MO	37.5149	-94.3994
Iatan	MO	39.479	-94.9847
Iberia	MO	38.0887	-92.2962
Iberia	OH	40.6823	-82.8334
Icard	NC	35.7255	-81.4585
Icehouse Canyon	AZ	33.3461	-110.8012
Ickesburg	PA	40.4587	-77.3541
Ida	LA	32.9989	-93.8964
Ida	MI	41.9037	-83.5628
Ida Grove	IA	42.3432	-95.4734
Idabel	OK	33.9074	-94.8222
Idaho	ID	43.8278	-115.8305
Idaho Falls	ID	43.4889	-112.0363
Idaho Springs	CO	39.7493	-105.5038
Idalia	CO	39.703	-102.294
Idalou	TX	33.6624	-101.6837
Idamay	WV	39.4925	-80.2547
Idana	KS	39.3615	-97.2664
Idanha	OR	44.7015	-122.0832
Idaville	IN	40.7588	-86.6506
Idaville	OR	45.5097	-123.8633
Idaville	PA	40.0216	-77.2062
Ideal	GA	32.3729	-84.189
Ideal	SD	43.54	-99.9218
Ider	AL	34.7026	-85.669
Idledale	CO	39.6689	-105.2432
Idlewild	CA	35.8096	-118.6705
Idyllwild-Pine Cove	CA	33.7442	-116.7307
Idylwood	VA	38.8892	-77.204
Igiugig	AK	59.301	-155.8633
Iglesia Antigua	TX	26.085	-97.832
Ignacio	CO	37.118	-107.6376
Igo	CA	40.4977	-122.5496
Ihlen	MN	43.9156	-96.3728
Ila	GA	34.1737	-83.2931
Ilchester	MD	39.2161	-76.7621
Iliamna	AK	59.7783	-154.8838
Iliff	CO	40.7592	-103.0661
Ilion	NY	43.0113	-75.0397
Illinois	IL	41.3991	-90.8997
Illiopolis	IL	39.8498	-89.2521
Ilwaco	WA	46.3127	-124.0267
Imbler	OR	45.4621	-117.9632
Imboden	AR	36.1997	-91.1774
Imbéry	PR	18.4371	-66.5565
Imlay	MI	43.0171	-83.0771
Imlay	NV	40.6581	-118.1441
Immokalee	FL	26.424	-81.4216
Imogene	IA	40.8777	-95.4292
Impact	TX	32.5002	-99.7465
Imperial	CA	32.8388	-115.572
Imperial	MO	38.3525	-90.3823
Imperial	NE	40.5144	-101.6372
Imperial	PA	40.4537	-80.2499
Imperial	TX	31.2668	-102.6947
Imperial Beach	CA	32.5691	-117.1149
Ina	IL	38.1499	-88.904
Inavale	NE	40.0923	-98.6484
Inchelium	WA	48.3637	-118.2456
Incline	NV	39.2657	-119.9463
Independence	CA	36.8303	-118.2079
Independence	IA	42.4622	-91.9032
Independence	IN	40.3379	-87.1716
Independence	KS	37.2329	-95.7136
Independence	KY	38.9574	-84.5474
Independence	LA	30.6361	-90.5052
Independence	MN	45.0186	-93.7198
Independence	MO	39.0855	-94.3521
Independence	MS	34.7078	-89.8075
Independence	OH	41.38	-81.6333
Independence	OR	44.8578	-123.1977
Independence	UT	40.4108	-111.2957
Independence	VA	36.6275	-81.1492
Independence	WI	44.3098	-91.4207
Independent Hill	VA	38.6445	-77.4251
Index	WA	47.8213	-121.5559
India Hook	SC	35.0144	-81.0281
Indiahoma	OK	34.6199	-98.752
Indialantic	FL	28.0862	-80.5683
Indian	IN	41.7143	-86.2322
Indian Bay	AR	34.3871	-91.0696
Indian Beach	NC	34.6856	-76.8982
Indian Creek	FL	25.8779	-80.1373
Indian Creek	IL	42.2272	-87.9784
Indian Falls	CA	40.0588	-120.9803
Indian Field	CT	41.0198	-73.608
Indian Harbour Beach	FL	28.1575	-80.6001
Indian Head	MD	38.5986	-77.1557
Indian Head Park	IL	41.7684	-87.8974
Indian Hills	CO	39.6299	-105.2475
Indian Hills	KY	38.2882	-85.6709
Indian Hills	NM	34.9832	-106.1398
Indian Hills	NV	39.0916	-119.7975
Indian Hills	TX	26.2111	-97.9191
Indian Lake	MO	38.1026	-91.4534
Indian Lake	PA	40.0418	-78.8669
Indian Lake	TX	26.0877	-97.5031
Indian Lake Estates	FL	27.7986	-81.3562
Indian Mountain Lake	PA	41.0003	-75.5075
Indian Point	MO	36.6466	-93.3461
Indian River	MI	45.4298	-84.622
Indian River Estates	FL	27.3552	-80.298
Indian River Shores	FL	27.7101	-80.382
Indian Rocks	PA	41.3722	-75.3228
Indian Rocks Beach	FL	27.8958	-82.8462
Indian Shores	FL	27.8532	-82.8446
Indian Springs	AL	33.3612	-86.7469
Indian Springs	GA	34.9606	-85.159
Indian Springs	MD	39.6456	-78.0074
Indian Springs	MT	48.9578	-115.0437
Indian Springs	NV	36.5718	-115.7203
Indian Springs	TX	30.6876	-94.7462
Indian Trail	NC	35.0686	-80.6512
Indian Wells	AZ	35.4093	-110.1144
Indian Wells	CA	33.6999	-116.3295
Indiana	PA	40.622	-79.1553
Indianapolis	IN	39.7767	-86.1459
Indianola	CA	40.81	-124.0784
Indianola	IA	41.363	-93.5655
Indianola	IL	39.9271	-87.7402
Indianola	MS	33.4489	-90.6438
Indianola	NE	40.2346	-100.4198
Indianola	OK	36.4445	-94.6747
Indianola	WA	47.7553	-122.5115
Indiantown	FL	27.0401	-80.4882
Indio	CA	33.7316	-116.236
Indio	TX	26.5489	-99.0959
Indio Hills	CA	33.8411	-116.2485
Indios	PR	17.9973	-66.8194
Industry	CA	34.0262	-117.9403
Industry	IL	40.3273	-90.6081
Industry	PA	40.6568	-80.4109
Industry	TX	29.9674	-96.4971
Inez	KY	37.8693	-82.5398
Inez	TX	28.8763	-96.7909
Ingalls	IN	39.959	-85.8058
Ingalls	KS	37.8286	-100.4533
Ingalls	OK	36.1047	-96.8708
Ingalls Park	IL	41.5204	-88.0345
Ingenio	PR	18.4452	-66.2239
Inger	MN	47.5633	-93.9773
Inglenook	CT	41.5231	-73.4735
Ingleside	TX	27.8706	-97.2079
Ingleside on the Bay	TX	27.8298	-97.2213
Inglewood	CA	33.9561	-118.3443
Inglewood	NE	41.416	-96.5024
Inglis	FL	29.033	-82.661
Ingold	NC	34.8277	-78.3518
Ingram	PA	40.4448	-80.0685
Ingram	TX	30.0771	-99.2375
Ingram	WI	45.5056	-90.8137
Inkerman	PA	41.2969	-75.8166
Inkom	ID	42.7965	-112.2546
Inkster	MI	42.2939	-83.3203
Inkster	ND	48.1513	-97.6441
Inland	NE	40.5953	-98.2231
Inman	KS	38.2324	-97.7722
Inman	NE	42.3819	-98.5298
Inman	SC	35.0458	-82.0885
Inman Mills	SC	35.0409	-82.1024
Inniswold	LA	30.3982	-91.0709
Innovation	VA	38.754	-77.5247
Innsbrook	MO	38.7616	-91.0544
Innsbrook	VA	37.6537	-77.5765
Inola	OK	36.1132	-95.5516
Institute	WV	38.3795	-81.7656
Intercourse	PA	40.0364	-76.1058
Interior	SD	43.7273	-101.9833
Interlachen	FL	29.6223	-81.8947
Interlaken	CA	36.9506	-121.7375
Interlaken	NJ	40.2343	-74.0159
Interlaken	NY	42.6178	-76.7255
Interlaken	UT	40.5412	-111.4753
Interlochen	MI	44.649	-85.7634
International Falls	MN	48.5864	-93.4077
Inver Grove Heights	MN	44.829	-93.0601
Inverness	CA	38.0828	-122.8549
Inverness	CO	39.5758	-104.8654
Inverness	FL	28.8422	-82.3423
Inverness	IL	42.1151	-88.1009
Inverness	MS	33.3542	-90.5912
Inverness	MT	48.5599	-110.7101
Inverness Highlands North	FL	28.8645	-82.377
Inverness Highlands South	FL	28.8007	-82.3372
Inwood	FL	28.0385	-81.7674
Inwood	IA	43.3092	-96.4344
Inwood	NY	40.6213	-73.757
Inwood	WV	39.3538	-78.0552
Inyokern	CA	35.6544	-117.8195
Iola	IL	38.8341	-88.6278
Iola	KS	37.9274	-95.4007
Iola	PA	41.1338	-76.5307
Iola	TX	30.7726	-96.0776
Iola	WI	44.5097	-89.1172
Iona	FL	26.5172	-81.9608
Iona	ID	43.5276	-111.9314
Iona	MN	43.9156	-95.7831
Ione	CA	38.3629	-120.9477
Ione	OR	45.5029	-119.822
Ione	WA	48.7398	-117.422
Ionia	IA	43.0359	-92.4584
Ionia	KS	39.6626	-98.344
Ionia	MI	42.9768	-85.0746
Ionia	MO	38.5037	-93.3235
Iota	LA	30.3261	-92.4956
Iowa	IA	41.6557	-91.5309
Iowa	LA	30.2414	-93.013
Iowa Colony	TX	29.4411	-95.4238
Iowa Falls	IA	42.5192	-93.2661
Iowa Park	TX	33.9628	-98.6809
Ipava	IL	40.3526	-90.3234
Ipswich	MA	42.6757	-70.822
Ipswich	SD	45.4435	-99.03
Iraan	TX	30.9129	-101.9001
Irasburg	VT	44.8008	-72.2906
Iredell	TX	31.986	-97.8717
Ireland	IN	38.4144	-86.9988
Irena	MO	40.5403	-94.3899
Irene	SD	43.0837	-97.1576
Ireton	IA	42.9749	-96.3216
Irmo	SC	34.1021	-81.1959
Iron	GA	31.0136	-84.8133
Iron	TN	35.0226	-87.5855
Iron Belt	WI	46.403	-90.3192
Iron Gate	VA	37.7989	-79.7906
Iron Horse	CA	39.7805	-120.4823
Iron Junction	MN	47.419	-92.6086
Iron Mountain	MI	45.8269	-88.0594
Iron Mountain Lake	MO	37.6909	-90.6217
Iron Post	OK	36.1558	-95.1352
Iron Ridge	WI	43.3981	-88.5319
Iron River	MI	46.0959	-88.6366
Iron River	WI	46.5793	-91.3999
Iron Station	NC	35.4539	-81.1547
Irondale	AL	33.5399	-86.6591
Irondale	GA	33.4833	-84.3655
Irondale	MO	37.8374	-90.6701
Irondale	OH	40.5722	-80.7257
Irondequoit	NY	43.2098	-77.5721
Ironton	MI	45.2569	-85.1929
Ironton	MN	46.4822	-94.0033
Ironton	MO	37.5958	-90.6298
Ironton	OH	38.5326	-82.6781
Ironton	WI	43.5442	-90.1455
Ironville	KY	38.4575	-82.6986
Ironville	PA	40.6586	-78.2157
Ironwood	MI	46.4522	-90.1504
Iroquois	IL	40.8289	-87.5842
Iroquois	SD	44.3679	-97.8495
Iroquois Point	HI	21.3207	-157.9774
Irrigon	OR	45.8951	-119.4888
Irvine	CA	33.6784	-117.7713
Irvine	KY	37.6964	-83.9683
Irving	IL	39.2055	-89.4052
Irving	TX	32.8577	-96.97
Irvington	IA	43.0129	-94.1957
Irvington	IL	38.4384	-89.1603
Irvington	KY	37.8781	-86.2855
Irvington	NY	41.0343	-73.867
Irvington	VA	37.6624	-76.42
Irvona	PA	40.7738	-78.5503
Irwin	IA	41.7901	-95.2068
Irwin	ID	43.4034	-111.2795
Irwin	IL	41.0531	-87.9839
Irwin	MO	37.5887	-94.2866
Irwin	PA	40.3251	-79.6998
Irwin	SC	34.6939	-80.8223
Irwindale	CA	34.1119	-117.9636
Irwinton	GA	32.8108	-83.1737
Isabel	KS	37.4672	-98.5515
Isabel	SD	45.3937	-101.4315
Isabela	PR	18.5017	-67.0237
Isabella	OK	36.239	-98.3264
Isanti	MN	45.4915	-93.2428
Iselin	NJ	40.5701	-74.3164
Ishpeming	MI	46.4703	-87.6751
Isla Vista	CA	34.4122	-119.8607
Islamorada, Village of Islands	FL	24.9844	-80.5433
Island	KY	37.4426	-87.1472
Island	OR	45.3358	-118.0492
Island Falls	ME	46.0087	-68.2639
Island Heights	NJ	39.9418	-74.1438
Island Lake	IL	42.2788	-88.2005
Island Park	ID	44.5342	-111.3378
Island Park	NY	40.6052	-73.6553
Island Pond	VT	44.814	-71.8855
Island Walk	FL	26.251	-81.711
Islandia	NY	40.8069	-73.1711
Islandton	SC	32.9093	-80.9359
Isle	MN	46.1381	-93.4558
Isle of Hope	GA	31.9859	-81.0525
Isle of Palms	SC	32.8039	-79.7524
Isleta	NM	34.9043	-106.699
Isleta	PR	18.3758	-67.1123
Isleton	CA	38.1613	-121.605
Islip	NY	40.7303	-73.2161
Islip Terrace	NY	40.7503	-73.1869
Ismay	MT	46.5002	-104.7929
Isola	MS	33.2634	-90.5923
Issaquah	WA	47.5445	-122.0491
Istachatta	FL	28.6619	-82.2745
Italy	TX	32.1865	-96.8858
Itasca	IL	41.9766	-88.0188
Itasca	TX	32.1587	-97.1479
Ithaca	MI	43.2911	-84.5957
Ithaca	NE	41.1593	-96.5395
Ithaca	NY	42.4439	-76.5031
Ithaca	OH	39.9377	-84.5533
Itmann	WV	37.5707	-81.4094
Itta Bena	MS	33.5009	-90.3243
Iuka	IL	38.6178	-88.7883
Iuka	KS	37.729	-98.7327
Iuka	MS	34.8074	-88.1969
Iva	SC	34.3081	-82.6634
Ivalee	AL	34.0372	-86.1472
Ivan	AR	33.902	-92.4332
Ivanhoe	CA	36.3834	-119.2201
Ivanhoe	MN	44.4643	-96.2517
Ivanhoe	NC	34.5836	-78.2517
Ivanhoe	TX	30.6796	-94.414
Ivanhoe	VA	36.8432	-80.9687
Ivanof Bay	AK	55.9182	-159.4933
Ives Estates	FL	25.9634	-80.1829
Ivesdale	IL	39.9458	-88.4558
Ivey	GA	32.9099	-83.2998
Ivins	UT	37.1738	-113.6808
Ivor	VA	36.9011	-76.8947
Ivy	VA	38.0636	-78.5992
Ivyland	PA	40.208	-75.0735
Ixonia	WI	43.1372	-88.5963
Iyanbito	NM	35.516	-108.4877
J-Six Ranchettes	AZ	31.9666	-110.4664
J.F. Villareal	TX	26.4199	-98.9788
JAARS	NC	34.8645	-80.7503
Jacinto	MS	34.7622	-88.4276
Jacinto	TX	29.7664	-95.2412
Jackpot	NV	41.9795	-114.6646
Jacks Creek	TN	35.4691	-88.5146
Jacksboro	TN	36.3352	-84.1927
Jacksboro	TX	33.2258	-98.1592
Jackson	AL	31.5323	-87.8912
Jackson	CA	38.3485	-120.7728
Jackson	GA	33.2924	-83.9678
Jackson	KY	37.5654	-83.3762
Jackson	LA	30.8346	-91.2085
Jackson	MI	42.2422	-84.402
Jackson	MN	43.6257	-94.9886
Jackson	MO	37.3799	-89.6541
Jackson	MS	32.3158	-90.2129
Jackson	MT	45.3679	-113.4097
Jackson	NC	36.3901	-77.4193
Jackson	NE	42.4482	-96.5713
Jackson	OH	39.0445	-82.6447
Jackson	SC	33.3286	-81.792
Jackson	TN	35.6541	-88.835
Jackson	WI	43.3199	-88.1641
Jackson	WY	43.4719	-110.7753
Jackson Center	OH	40.439	-84.0408
Jackson Center	PA	41.2731	-80.1397
Jackson Heights	NC	35.2236	-77.6333
Jackson Junction	IA	43.1013	-92.0462
Jackson Lake	CO	40.3701	-104.0592
Jackson Springs	NC	35.2127	-79.6298
Jacksonboro	SC	32.7718	-80.4769
Jacksonburg	OH	39.5384	-84.5033
Jacksonburg	WV	39.5359	-80.6387
Jacksonport	AR	35.6422	-91.3079
Jacksons' Gap	AL	32.884	-85.815
Jacksontown	OH	39.9656	-82.4098
Jacksonville	AL	33.8101	-85.7552
Jacksonville	AR	34.8805	-92.1306
Jacksonville	FL	30.3369	-81.6616
Jacksonville	GA	31.8134	-82.9758
Jacksonville	IA	41.6451	-95.1517
Jacksonville	IL	39.7292	-90.2322
Jacksonville	MO	39.5878	-92.4729
Jacksonville	NC	34.7297	-77.3937
Jacksonville	NY	42.5061	-76.6188
Jacksonville	OH	39.4759	-82.0795
Jacksonville	OR	42.3126	-122.9692
Jacksonville	PA	40.5609	-79.3018
Jacksonville	TX	31.9595	-95.2657
Jacksonville	VT	42.794	-72.8156
Jacksonville Beach	FL	30.2725	-81.3856
Jacksonwald	PA	40.3311	-75.8361
Jacob	FL	30.8855	-85.4136
Jacobus	PA	39.8825	-76.7121
Jacona	NM	35.8887	-106.0386
Jaconita	NM	35.8856	-106.0611
Jacumba	CA	32.6365	-116.1907
Jaffrey	NH	42.8114	-72.0234
Jagual	PR	18.161	-65.9991
Jaguas	PR	18.3074	-66.4777
Jakes Corner	AZ	34.0082	-111.3202
Jakin	GA	31.0901	-84.9823
Jal	NM	32.1148	-103.19
Jalapa	IN	40.6248	-85.7412
Jamaica	IA	41.8454	-94.307
Jamaica	VT	43.0952	-72.7746
Jamaica Beach	TX	29.1904	-94.9793
James	NC	35.0454	-76.9981
James	PA	41.6157	-78.8474
James	WY	41.564	-109.5365
James Island	SC	32.7361	-79.9372
Jamesburg	NJ	40.349	-74.4402
Jameson	MO	40.0059	-93.9878
Jamesport	MO	39.9746	-93.8026
Jamesport	NY	40.961	-72.5832
Jamestown	CA	37.9582	-120.4071
Jamestown	CO	40.123	-105.3931
Jamestown	IN	39.9286	-86.626
Jamestown	KS	39.5995	-97.8613
Jamestown	KY	36.9906	-85.0644
Jamestown	LA	32.3419	-93.2066
Jamestown	MO	38.7692	-92.4839
Jamestown	NC	35.9984	-79.9346
Jamestown	ND	46.9059	-98.6936
Jamestown	NM	35.4693	-108.4396
Jamestown	NY	42.0976	-79.2361
Jamestown	OH	39.6572	-83.7538
Jamestown	PA	41.4841	-80.4372
Jamestown	SC	33.2859	-79.6946
Jamestown	TN	36.431	-84.9327
Jamestown	WA	48.1228	-123.091
Jamestown West	NY	42.0885	-79.281
Jamesville	NC	35.8122	-76.9002
Jamesville Colony	SD	43.1015	-97.4818
Jamison	PA	41.2973	-76.3703
Jamul	CA	32.7184	-116.8709
Jan Phyl	FL	28.0162	-81.7938
Jane	MO	36.5403	-94.3078
Jane Lew	WV	39.1108	-80.408
Janesville	CA	40.3011	-120.4903
Janesville	IA	42.6458	-92.4624
Janesville	IL	39.3752	-88.245
Janesville	MN	44.1198	-93.7097
Janesville	WI	42.6847	-89.0132
Jansen	CO	37.1582	-104.5501
Jansen	NE	40.184	-97.0848
Jarales	NM	34.6155	-106.7606
Jardin de San Julian	TX	26.5254	-99.0999
Jardine	MT	45.0565	-110.6186
Jarratt	VA	36.816	-77.4689
Jarrell	TX	30.8103	-97.6151
Jarrettsville	MD	39.6007	-76.4724
Jasmine Estates	FL	28.2961	-82.6892
Jasonville	IN	39.1615	-87.1996
Jasper	AL	33.8511	-87.2683
Jasper	AR	36.0121	-93.1875
Jasper	FL	30.4559	-82.9342
Jasper	GA	34.4662	-84.4359
Jasper	IN	38.3932	-86.9406
Jasper	MI	41.7859	-84.0403
Jasper	MN	43.8489	-96.3996
Jasper	MO	37.3357	-94.3028
Jasper	OR	43.987	-122.9163
Jasper	TN	35.0683	-85.6212
Jasper	TX	30.9227	-93.9933
Jauca	PR	17.9626	-66.367
Java	SD	45.5038	-99.8839
Jay	FL	30.9504	-87.1523
Jay	OK	36.4271	-94.7956
Jayton	TX	33.2502	-100.5749
Jayuya	PR	18.2198	-66.5983
Jean Lafitte	LA	29.7534	-90.1016
Jeanerette	LA	29.9152	-91.6763
Jeannette	PA	40.3278	-79.6139
Jeddito	AZ	35.7682	-110.1278
Jeddo	PA	40.9904	-75.8958
Jeff	KY	37.2108	-83.1385
Jeffers	MN	44.0559	-95.1954
Jeffers	MT	45.3481	-111.7037
Jeffers Gardens	OR	46.1518	-123.8521
Jefferson	GA	34.1362	-83.6022
Jefferson	IA	42.0177	-94.3794
Jefferson	IN	40.2793	-86.5911
Jefferson	LA	29.9604	-90.1559
Jefferson	MD	39.3653	-77.5407
Jefferson	MO	38.5675	-92.1753
Jefferson	MT	46.3779	-112.0305
Jefferson	NC	36.4206	-81.4683
Jefferson	NY	42.4782	-74.6033
Jefferson	OH	41.7384	-80.7688
Jefferson	OK	36.7203	-97.7909
Jefferson	OR	44.7166	-123.006
Jefferson	PA	39.8123	-76.843
Jefferson	SC	34.6512	-80.3841
Jefferson	SD	42.6043	-96.5661
Jefferson	TN	36.1208	-83.4833
Jefferson	TX	32.7635	-94.3508
Jefferson	WI	43.004	-88.8085
Jefferson	WV	38.3771	-81.7869
Jefferson Heights	NY	42.2356	-73.8821
Jefferson Hills	PA	40.2972	-79.9425
Jefferson Valley-Yorktown	NY	41.3187	-73.7999
Jeffersontown	KY	38.2055	-85.5697
Jeffersonville	GA	32.6863	-83.3427
Jeffersonville	IL	38.4425	-88.404
Jeffersonville	IN	38.3324	-85.6961
Jeffersonville	KY	37.9745	-83.8555
Jeffersonville	NY	41.7775	-74.9259
Jeffersonville	OH	39.6534	-83.5516
Jeffersonville	VT	44.6466	-72.8261
Jeffrey	WY	42.483	-107.8291
Jeisyville	IL	39.5792	-89.4081
Jekyll Island	GA	31.0637	-81.4187
Jellico	TN	36.5716	-84.1162
Jemez Pueblo	NM	35.6066	-106.7322
Jemez Springs	NM	35.7731	-106.691
Jemison	AL	32.9707	-86.7331
Jena	LA	31.6902	-92.1286
Jenera	OH	40.8995	-83.7271
Jenison	MI	42.9019	-85.8273
Jenkins	KY	37.1695	-82.648
Jenkins	MN	46.6511	-94.3282
Jenkinsburg	GA	33.3206	-84.0373
Jenkinsville	SC	34.3111	-81.2867
Jenkintown	PA	40.0963	-75.1298
Jenks	OK	35.9982	-95.9734
Jenner	CA	38.459	-123.1275
Jennerstown	PA	40.1633	-79.061
Jennette	AR	35.1581	-90.4188
Jennings	FL	30.5968	-83.107
Jennings	KS	39.6805	-100.2932
Jennings	LA	30.224	-92.6583
Jennings	MD	39.6487	-79.1835
Jennings	MI	44.3325	-85.2972
Jennings	MO	38.7231	-90.2644
Jennings	OK	36.1823	-96.5692
Jennings Lodge	OR	45.3935	-122.6155
Jensen	UT	40.3695	-109.3556
Jensen Beach	FL	27.244	-80.2411
Jericho	AR	35.2877	-90.2305
Jericho	NY	40.7874	-73.5416
Jericho	VT	44.5027	-72.9903
Jerico Springs	MO	37.619	-94.0152
Jermyn	PA	41.5273	-75.5454
Jerome	AR	33.3972	-91.4705
Jerome	AZ	34.7471	-112.1075
Jerome	ID	42.7181	-114.5158
Jerome	IL	39.7678	-89.6784
Jerome	IN	40.4566	-85.9329
Jerome	PA	40.2135	-78.9809
Jeromesville	OH	40.8038	-82.1962
Jerry	OH	41.2537	-83.6023
Jersey	GA	33.7169	-83.8043
Jersey	NJ	40.7114	-74.0648
Jersey	OH	40.0587	-82.7206
Jersey	TX	29.8929	-95.5772
Jersey Shore	PA	41.2007	-77.2666
Jerseytown	PA	41.089	-76.5802
Jerseyville	IL	39.1172	-90.3267
Jerusalem	AR	35.4076	-92.823
Jerusalem	OH	39.8519	-81.0959
Jessie	ND	47.5402	-98.2291
Jessup	MD	39.1491	-76.7764
Jessup	PA	41.4522	-75.5413
Jesterville	MD	38.2905	-75.8899
Jesup	GA	31.5946	-81.8957
Jesup	IA	42.4745	-92.0656
Jet	OK	36.6665	-98.1816
Jetmore	KS	37.9866	-99.8847
Jette	MT	47.7169	-114.1906
Jewell	KS	39.6716	-98.1524
Jewell Junction	IA	42.3116	-93.6387
Jewell Ridge	VA	37.1858	-81.7874
Jewett	CT	41.6072	-71.9798
Jewett	IL	39.2077	-88.2431
Jewett	OH	40.3681	-81.003
Jewett	TX	31.3626	-96.1455
Jim Falls	WI	45.0478	-91.2719
Jim Thorpe	PA	40.8572	-75.7763
Jimmerson Lake	IN	41.7022	-85.0605
Joanna	SC	34.4159	-81.8002
Joaquin	TX	31.9656	-94.0484
Jobos	PR	17.9607	-66.1655
Jobstown	NJ	40.0309	-74.7005
Joes	CO	39.6596	-102.6785
Joffre	PA	40.3809	-80.3532
Johannesburg	CA	35.3719	-117.6418
John Day	OR	44.4181	-118.9563
John Sevier	TN	36.0379	-83.8258
Johns Creek	GA	34.0327	-84.2038
Johnsburg	IL	42.3832	-88.2468
Johnson	AR	36.1339	-94.1743
Johnson	CO	38.8119	-106.1071
Johnson	IN	38.274	-87.7481
Johnson	KS	37.5704	-101.7448
Johnson	MN	45.5723	-96.294
Johnson	NE	40.4105	-95.9999
Johnson	NY	42.1253	-75.9634
Johnson	OK	35.4138	-96.8493
Johnson	OR	45.4042	-122.5782
Johnson	TN	36.3423	-82.3809
Johnson	TX	30.2721	-98.4071
Johnson	VT	44.637	-72.6787
Johnson Creek	WI	43.0791	-88.7711
Johnson Lane	NV	39.0642	-119.7202
Johnson Park	CA	40.9212	-121.6295
Johnson Prairie	OK	36.0791	-94.9759
Johnson Siding	SD	44.0846	-103.438
Johnsonburg	NJ	40.963	-74.871
Johnsonburg	PA	41.4922	-78.6788
Johnsonville	IL	38.5209	-88.5382
Johnsonville	SC	33.8142	-79.4443
Johnston	IA	41.6919	-93.7245
Johnston	IL	37.821	-88.9293
Johnston	SC	33.8334	-81.8048
Johnstonville	CA	40.3802	-120.5861
Johnstown	CO	40.3072	-104.9112
Johnstown	NE	42.5721	-100.0563
Johnstown	NY	43.0073	-74.3751
Johnstown	OH	40.1491	-82.6869
Johnstown	PA	40.3261	-78.9191
Johnstown	WY	43.1138	-108.6899
Johnsville	CA	39.7697	-120.6998
Joice	IA	43.3641	-93.4573
Joiner	AR	35.5074	-90.1507
Joliet	IL	41.5177	-88.1488
Joliet	MT	45.4844	-108.9721
Jolivue	VA	38.1111	-79.0683
Jolley	IA	42.4794	-94.7191
Jolly	TX	33.8753	-98.3492
Jolmaville	WI	46.4331	-90.7498
Jones	OK	35.5667	-97.2889
Jones Creek	TX	28.975	-95.4685
Jones Mills	AR	34.4449	-92.9015
Jones Valley	CA	40.7013	-122.242
Jonesboro	AR	35.8198	-90.679
Jonesboro	GA	33.5208	-84.3547
Jonesboro	IL	37.451	-89.2666
Jonesboro	IN	40.4797	-85.6304
Jonesboro	LA	32.2335	-92.7106
Jonesborough	TN	36.296	-82.4763
Jonesburg	MO	38.8562	-91.3038
Jonesport	ME	44.5354	-67.6076
Jonestown	MS	34.3222	-90.4543
Jonestown	PA	40.413	-76.4807
Jonestown	TX	30.4817	-97.932
Jonesville	IN	39.0598	-85.8879
Jonesville	LA	31.6223	-91.8344
Jonesville	MI	41.9794	-84.6658
Jonesville	NC	36.2353	-80.8337
Jonesville	SC	34.8339	-81.6824
Jonesville	VA	36.6871	-83.1153
Joplin	MO	37.0752	-94.5013
Joplin	MT	48.5594	-110.7729
Joppa	AL	34.2996	-86.5499
Joppa	IL	37.2092	-88.847
Joppatowne	MD	39.4166	-76.3522
Jordan	MN	44.6646	-93.6402
Jordan	MT	47.3211	-106.9099
Jordan	NY	43.0671	-76.4729
Jordan Hill	LA	31.8591	-92.5156
Jordan Valley	OR	42.9793	-117.0574
Joseph	AZ	34.9637	-110.329
Joseph	OR	45.3525	-117.2304
Joseph	UT	38.6248	-112.2198
Josephine	TX	33.0631	-96.3166
Josephville	MO	38.8305	-90.7883
Joshua	TX	32.4591	-97.3838
Joshua Tree	CA	34.1236	-116.3129
Joslin	IL	41.5446	-90.2219
Jourdanton	TX	28.914	-98.5408
Jovista	CA	35.794	-119.1896
Joy	IL	41.1969	-90.8788
Joyce	LA	31.9347	-92.5851
Juana Díaz	PR	18.0533	-66.5043
Juarez	TX	26.2009	-97.7296
Jud	ND	46.5258	-98.8976
Juda	WI	42.59	-89.5092
Judah	IN	38.9596	-86.5424
Judith Gap	MT	46.6791	-109.7533
Judson	IN	39.8135	-87.1359
Judson	SC	34.8335	-82.4272
Judsonia	AR	35.2764	-91.6416
Judyville	IN	40.3584	-87.3968
Jugtown	MD	39.6143	-77.5943
Jugtown	PA	40.3362	-78.327
Julesburg	CO	40.9849	-102.2627
Juliaetta	ID	46.5747	-116.7081
Julian	CA	33.0735	-116.5889
Julian	NE	40.5192	-95.8671
Julian	PA	40.8615	-77.9429
Juliette	GA	33.1137	-83.8084
Juliustown	NJ	40.0121	-74.6715
Jump River	WI	45.3555	-90.7964
Jumpertown	MS	34.7061	-88.6676
Juncal	PR	18.3124	-66.9218
Juncos	PR	18.2258	-65.9159
Junction	AR	33.0221	-92.7236
Junction	CA	40.736	-123.0846
Junction	GA	32.6036	-84.4582
Junction	IL	37.7234	-88.2377
Junction	KS	39.0272	-96.8523
Junction	KY	37.5852	-84.7893
Junction	LA	33.0073	-92.7224
Junction	MO	37.574	-90.2932
Junction	OH	39.7216	-82.3001
Junction	OR	44.2119	-123.2002
Junction	TX	30.4908	-99.7732
Junction	UT	38.2361	-112.2246
Junction	WI	44.5949	-89.7697
June Lake	CA	37.7618	-119.1147
June Park	FL	28.0717	-80.6878
Juneau	AK	58.3729	-134.1784
Juneau	WI	43.4029	-88.7033
Juniata	NE	40.5902	-98.507
Juniata Gap	PA	40.5518	-78.4332
Juniata Terrace	PA	40.5855	-77.5784
Junior	WV	38.9766	-79.9526
Juniper Canyon	OR	44.1998	-120.7467
Juno Beach	FL	26.8755	-80.0596
Juno Ridge	FL	26.849	-80.062
Juntura	OR	43.7487	-118.0788
Jupiter	FL	26.9186	-80.1169
Jupiter Farms	FL	26.9225	-80.218
Jupiter Inlet Colony	FL	26.948	-80.0752
Jupiter Island	FL	27.0269	-80.1019
Jurupa Valley	CA	34.0026	-117.4676
Justice	IL	41.7534	-87.8269
Justice	OK	36.2908	-95.5636
Justice	WV	37.6014	-81.8337
Justice Addition	WV	37.8899	-81.993
Justin	TX	33.0818	-97.3142
K-Bar Ranch	TX	27.9928	-97.9267
K. I. Sawyer	MI	46.3293	-87.3653
Kaaawa	HI	21.5431	-157.8505
Kaanapali	HI	20.9305	-156.6864
Kachemak	AK	59.6745	-151.4363
Kachina	AZ	35.0924	-111.696
Kadoka	SD	43.8286	-101.5012
Kahaluu	HI	21.4564	-157.8421
Kahaluu-Keauhou	HI	19.5731	-155.9573
Kahite	TN	35.5687	-84.2365
Kahlotus	WA	46.6432	-118.5561
Kahoka	MO	40.4236	-91.7187
Kahuku	HI	21.6789	-157.9432
Kahului	HI	20.8685	-156.4656
Kaibab	AZ	36.8797	-112.7256
Kaibab Estates West	AZ	35.2748	-112.4985
Kaibito	AZ	36.592	-111.1071
Kailua	HI	19.6456	-155.9977
Kaiminani	HI	19.7567	-156.0011
Kaka	AZ	32.5123	-112.3138
Kake	AK	56.9753	-133.9037
Kaktovik	AK	70.1215	-143.6294
Kalaeloa	HI	21.3135	-158.065
Kalaheo	HI	21.9186	-159.5187
Kalama	WA	46.0171	-122.8419
Kalamazoo	MI	42.2752	-85.5885
Kalapana	HI	19.3566	-154.9752
Kaleva	MI	44.3723	-86.0136
Kalida	OH	40.9862	-84.1942
Kalifornsky	AK	60.4534	-151.2203
Kalihiwai	HI	22.2176	-159.4492
Kalispell	MT	48.2162	-114.3276
Kalkaska	MI	44.7316	-85.1843
Kaloko	HI	19.7284	-155.9537
Kalona	IA	41.4874	-91.7018
Kaltag	AK	64.3141	-158.7788
Kamaili	HI	19.4391	-154.9188
Kamas	UT	40.65	-111.2734
Kamiah	ID	46.2268	-116.0283
Kampsville	IL	39.2972	-90.6129
Kamrar	IA	42.3897	-93.7279
Kanab	UT	37.0347	-112.53
Kanarraville	UT	37.5378	-113.181
Kanauga	OH	38.8417	-82.1505
Kanawha	IA	42.9342	-93.7932
Kanawha	WV	39.2041	-81.4578
Kandiyohi	MN	45.1315	-94.9328
Kane	IL	39.1905	-90.3512
Kane	PA	41.663	-78.809
Kaneohe	HI	21.4093	-157.7896
Kaneohe Base	HI	21.4454	-157.7514
Kaneville	IL	41.8332	-88.5216
Kangley	IL	41.148	-88.8721
Kankakee	IL	41.1017	-87.8637
Kannapolis	NC	35.4799	-80.6475
Kanopolis	KS	38.7081	-98.1581
Kanorado	KS	39.3365	-102.0373
Kanosh	UT	38.8014	-112.4374
Kansas	AL	33.9028	-87.5566
Kansas	IL	39.5545	-87.9396
Kansas	KS	39.1225	-94.7418
Kansas	MO	39.1224	-94.5551
Kansas	OH	41.2452	-83.2839
Kansas	OK	36.2054	-94.7889
Kapaa	HI	22.0882	-159.3519
Kapaau	HI	20.2346	-155.8017
Kapalua	HI	20.9941	-156.6431
Kaplan	LA	30.006	-92.2839
Kapolei	HI	21.3399	-158.0678
Kapowsin	WA	46.9684	-122.223
Kapp Heights	PA	40.8995	-76.8089
Kappa	IL	40.6754	-89.006
Karlsruhe	ND	48.091	-100.6162
Karlstad	MN	48.578	-96.5161
Karluk	AK	57.591	-154.3634
Karnak	IL	37.2942	-88.9761
Karnes	TX	28.8854	-97.9005
Karns	PA	40.997	-79.7264
Karns	TN	35.9778	-84.1091
Karthaus	PA	41.122	-78.1206
Kasaan	AK	55.5611	-132.4068
Kaser	NY	41.1213	-74.0686
Kasigluk	AK	60.8638	-162.5366
Kasilof	AK	60.3195	-151.2328
Kaskaskia	IL	37.9213	-89.9163
Kasota	MN	44.2919	-93.9683
Kasson	MN	44.0325	-92.7483
Katherine	AZ	35.2208	-114.5613
Kathleen	FL	28.1192	-82.04
Kathryn	ND	46.6812	-97.9704
Katie	OK	34.5907	-97.3256
Katonah	NY	41.2551	-73.6852
Katy	TX	29.7909	-95.8407
Kaufman	TX	32.5836	-96.3167
Kaukauna	WI	44.2768	-88.2639
Kaumakani	HI	21.9178	-159.6273
Kaunakakai	HI	21.0942	-157.0009
Kauneonga Lake	NY	41.6893	-74.8331
Kaw	OK	36.7667	-96.8618
Kawela Bay	HI	21.699	-157.9989
Kayak Point	WA	48.1425	-122.3423
Kaycee	WY	43.71	-106.6373
Kayenta	AZ	36.7172	-110.2605
Kaylor	SD	43.1936	-97.8441
Kaysville	UT	41.0293	-111.9451
Keaau	HI	19.6233	-155.0483
Keachi	LA	32.168	-93.9145
Kealakekua	HI	19.5287	-155.9111
Keams Canyon	AZ	35.8208	-110.2037
Kean University	NJ	40.6779	-74.2331
Keansburg	NJ	40.4519	-74.1556
Kearney	MO	39.3551	-94.3586
Kearney	NE	40.7017	-99.0823
Kearney Park	MS	32.59	-90.3164
Kearns metro	UT	40.6519	-112.0094
Kearny	AZ	33.0564	-110.9071
Kearny	NJ	40.7523	-74.1231
Keasbey	NJ	40.5147	-74.3119
Keats	KS	39.2168	-96.7074
Kechi	KS	37.7948	-97.2665
Keddie	CA	40.0059	-120.9524
Keedysville	MD	39.4863	-77.6976
Keefton	OK	35.5785	-95.3063
Keego Harbor	MI	42.6083	-83.3458
Keeler	CA	36.4867	-117.8733
Keeler Farm	NM	32.3161	-107.7602
Keene	CA	35.2318	-118.6131
Keene	KY	37.9422	-84.6428
Keene	NH	42.9538	-72.3069
Keene	TX	32.3961	-97.3235
Keener	NC	35.1211	-78.2984
Keenes	IL	38.3386	-88.6419
Keenesburg	CO	40.1552	-104.5634
Keensburg	IL	38.3518	-87.8683
Keeseville	NY	44.5041	-73.4811
Keewatin	MN	47.3994	-93.0842
Keezletown	VA	38.4128	-78.7977
Keiser	AR	35.674	-90.096
Keithsburg	IL	41.1	-90.9361
Keizer	OR	45.003	-123.0245
Kekaha	HI	21.9675	-159.7145
Kekoskee	WI	43.5006	-88.5846
Kelayres	PA	40.9007	-76.0046
Kelford	NC	36.1812	-77.2243
Kell	IL	38.4876	-88.9
Keller	TX	32.9329	-97.2245
Keller	VA	37.6211	-75.7644
Keller	WA	48.0852	-118.7164
Kellerton	IA	40.7104	-94.0499
Kelley	IA	41.9509	-93.665
Kelleys Island	OH	41.6026	-82.7065
Kelliher	MN	47.9482	-94.4378
Kellnersville	WI	44.2252	-87.8031
Kellogg	IA	41.718	-92.9072
Kellogg	ID	47.535	-116.1327
Kellogg	MN	44.307	-91.9987
Kellogg Point	CT	41.4682	-73.4599
Kelly	KS	39.7368	-96.0007
Kelly	NC	34.464	-78.311
Kelly	WY	43.6219	-110.6321
Kelly Ridge	CA	39.5288	-121.4663
Kellyton	AL	32.9792	-86.0346
Kellyville	OK	35.969	-96.1939
Kelseyville	CA	38.9702	-122.8314
Kelso	MO	37.1922	-89.5504
Kelso	WA	46.1168	-122.8865
Kemah	TX	29.5286	-95.02
Kemmerer	WY	41.7785	-110.5528
Kemp	OK	33.7696	-96.3544
Kemp	TX	32.4336	-96.2231
Kemp Mill	MD	39.0411	-77.022
Kempner	TX	31.0755	-97.9727
Kemps Mill	MD	39.6269	-77.8139
Kempton	IL	40.9355	-88.2363
Kempton	IN	40.2878	-86.2296
Kempton	PA	40.6288	-75.8556
Ken Caryl	CO	39.5767	-105.1137
Kenai	AK	60.5622	-151.2081
Kenansville	NC	34.9598	-77.966
Kenbridge	VA	36.9609	-78.1284
Kendale Lakes	FL	25.7069	-80.4116
Kendall	FL	25.6695	-80.3547
Kendall	WA	48.9155	-122.1326
Kendall	WI	43.7927	-90.3676
Kendall Park	NJ	40.4134	-74.5625
Kendall West	FL	25.7068	-80.4407
Kendallville	IN	41.4434	-85.2582
Kendleton	TX	29.4438	-96.0066
Kendrick	ID	46.6142	-116.6613
Kendrick	OK	35.7853	-96.7755
Kenedy	TX	28.8088	-97.8537
Kenefic	OK	34.15	-96.3644
Kenefick	TX	30.1029	-94.8416
Kenel	SD	45.8545	-100.4592
Kenesaw	NE	40.6189	-98.6576
Kenhorst	PA	40.3068	-75.9438
Kenilworth	IL	42.0888	-87.7145
Kenilworth	NJ	40.6781	-74.2881
Kenilworth	PA	40.2249	-75.6343
Kenilworth	UT	39.6803	-110.8145
Kenly	NC	35.6008	-78.1279
Kenmar	PA	41.2545	-76.955
Kenmare	ND	48.6728	-102.072
Kenmore	NY	42.9646	-78.8713
Kenmore	WA	47.7499	-122.2472
Kennan	WI	45.5301	-90.5868
Kennard	IN	39.9063	-85.5221
Kennard	NE	41.4751	-96.2036
Kennard	TX	31.3575	-95.1854
Kennebec	SD	43.9035	-99.862
Kennebunk	ME	43.3841	-70.5442
Kennebunkport	ME	43.3632	-70.4603
Kennedale	TX	32.644	-97.2172
Kennedy	AL	33.5807	-87.9855
Kennedy	CA	37.929	-121.2458
Kennedy	MN	48.6437	-96.9105
Kennedy	NY	42.1589	-79.0983
Kennedy Meadows	CA	36.0076	-118.1099
Kennedyville	MD	39.3032	-75.9942
Kenner	LA	30.0102	-90.2548
Kennerdell	PA	41.2787	-79.822
Kennesaw	GA	34.0272	-84.6171
Kennesaw State University	GA	34.0379	-84.5826
Kenneth	FL	27.8161	-82.7146
Kenneth	MN	43.7543	-96.0725
Kennett	MO	36.2402	-90.0472
Kennett Square	PA	39.8438	-75.7113
Kennewick	WA	46.1976	-119.1759
Kenney	IL	40.0979	-89.0861
Kenny Lake	AK	61.6216	-144.8213
Keno	OR	42.1311	-121.9283
Kenosha	WI	42.5875	-87.88
Kenova	WV	38.4022	-82.5821
Kensal	ND	47.3	-98.7321
Kensett	AR	35.2352	-91.6713
Kensett	IA	43.3534	-93.2108
Kensington	CA	37.9051	-122.2842
Kensington	CT	41.6256	-72.7687
Kensington	KS	39.7667	-99.0328
Kensington	MD	39.0268	-77.0737
Kensington	MN	45.7782	-95.6969
Kensington	NY	40.7931	-73.7222
Kensington Park	FL	27.3567	-82.495
Kent	IA	40.9536	-94.4611
Kent	IN	38.7374	-85.5392
Kent	MI	43.2264	-85.7555
Kent	MN	46.4381	-96.6826
Kent	OH	41.1476	-81.362
Kent	WA	47.388	-122.2127
Kent Acres	DE	39.1322	-75.5161
Kent Estates	IA	41.4665	-91.0569
Kent Narrows	MD	38.9765	-76.2434
Kentfield	CA	37.9359	-122.559
Kentland	IN	40.774	-87.4465
Kenton	DE	39.2274	-75.6647
Kenton	OH	40.6445	-83.61
Kenton	OK	36.9064	-102.9652
Kenton	TN	36.2022	-89.018
Kenton Vale	KY	39.0514	-84.5199
Kentwood	LA	30.9338	-90.5152
Kentwood	MI	42.8848	-85.5925
Kenvil	NJ	40.8811	-74.6197
Kenvir	KY	36.8531	-83.1538
Kenwood	CA	38.4154	-122.5388
Kenwood	OH	39.2077	-84.3751
Kenwood	OK	36.3012	-94.9979
Kenwood Estates	FL	26.6276	-80.1152
Kenyon	MN	44.2726	-92.9864
Keo	AR	34.6093	-92.0116
Keokea	HI	20.721	-156.3624
Keokee	VA	36.8625	-82.9137
Keokuk	IA	40.4095	-91.4025
Keomah	IA	41.2868	-92.5369
Keosauqua	IA	40.7346	-91.9603
Keota	IA	41.3651	-91.9533
Keota	OK	35.2574	-94.9223
Keowee Key	SC	34.8209	-82.9123
Kep'el	CA	41.2841	-123.819
Kerby	OR	42.1998	-123.6457
Kerens	TX	32.1312	-96.2257
Kerhonkson	NY	41.7826	-74.2754
Kerkhoven	MN	45.1914	-95.3183
Kerman	CA	36.725	-120.0625
Kermit	TX	31.8539	-103.0924
Kermit	WV	37.8425	-82.4086
Kernersville	NC	36.1062	-80.0819
Kernville	CA	35.755	-118.4309
Kerr	MT	47.6764	-114.183
Kerrick	MN	46.3391	-92.5852
Kerrtown	PA	41.6266	-80.1691
Kerrville	TX	30.0377	-99.1324
Kersey	CO	40.3956	-104.5783
Kersey	PA	41.3573	-78.6092
Kershaw	SC	34.5444	-80.5865
Keshena	WI	44.8668	-88.5853
Keswick	CA	40.613	-122.4608
Keswick	IA	41.4545	-92.2383
Keswick	VA	38.0145	-78.3616
Ketchikan	AK	55.3571	-131.6746
Ketchum	ID	43.6877	-114.3801
Ketchum	OK	36.5176	-95.0373
Ketchuptown	SC	34.1091	-79.1557
Ketron Island	WA	47.1563	-122.6341
Kettering	MD	38.8897	-76.7903
Kettering	OH	39.696	-84.1504
Kettle Falls	WA	48.6056	-118.0621
Kettle River	MN	46.4862	-92.8776
Kettleman	CA	36.009	-119.9629
Kettlersville	OH	40.4353	-84.2549
Keuka Park	NY	42.6125	-77.0924
Kevil	KY	37.0842	-88.8829
Kevin	MT	48.7456	-111.9658
Kewanee	IL	41.2391	-89.9257
Kewanna	IN	41.0193	-86.4125
Kewaskum	WI	43.5176	-88.2306
Kewaunee	WI	44.4636	-87.5217
Key Biscayne	FL	25.6907	-80.1656
Key Center	WA	47.3306	-122.7549
Key Colony Beach	FL	24.7234	-81.0216
Key Largo	FL	25.1226	-80.4116
Key Vista	FL	28.1941	-82.7698
Key West	FL	24.5651	-81.7755
Keyes	CA	37.5573	-120.9114
Keyes	OK	36.8076	-102.2517
Keyesport	IL	38.7464	-89.2738
Keyport	NJ	40.4326	-74.2003
Keyport	WA	47.7002	-122.6243
Keys	OK	35.8028	-94.9414
Keyser	WV	39.4394	-78.9821
Keystone	CO	39.5739	-105.9347
Keystone	FL	28.1276	-82.6081
Keystone	IA	41.9995	-92.1982
Keystone	IN	40.5922	-85.2625
Keystone	NE	41.2187	-101.5841
Keystone	SD	43.8949	-103.4268
Keystone	WV	37.4158	-81.4462
Keystone Heights	FL	29.7829	-82.0356
Keysville	GA	33.2362	-82.2293
Keysville	VA	37.039	-78.4804
Keytesville	MO	39.4314	-92.9378
Kezar Falls	ME	43.8071	-70.8753
Kiamesha Lake	NY	41.6808	-74.6686
Kiana	AK	66.9726	-160.4344
Kiawah Island	SC	32.6164	-80.0606
Kibler	AR	35.4252	-94.2361
Kickapoo Site 1	KS	39.7145	-95.6484
Kickapoo Site 2	KS	39.7029	-95.6495
Kickapoo Site 5	KS	39.6735	-95.6842
Kickapoo Site 6	KS	39.6918	-95.6905
Kickapoo Site 7	KS	39.6895	-95.6713
Kickapoo Tribal Center	KS	39.6722	-95.6453
Kicking Horse	MT	47.4612	-114.0603
Kidder	MO	39.782	-94.1025
Kidder	SD	45.8817	-97.7138
Kidron	OH	40.7464	-81.7495
Kief	ND	47.859	-100.5142
Kiefer	OK	35.9438	-96.0531
Kiel	WI	43.916	-88.0265
Kieler	WI	42.5823	-90.6052
Kiester	MN	43.5365	-93.7112
Kihei	HI	20.7661	-156.4352
Kila	MT	48.1215	-114.4767
Kilauea	HI	22.212	-159.3987
Kilbourne	IL	40.1519	-90.0115
Kilbourne	LA	32.9972	-91.3139
Kilbourne	OH	40.3323	-82.9592
Kilby Butte Colony	MT	46.4762	-108.3604
Kildare	OK	36.8084	-97.05
Kildeer	IL	42.1814	-88.0489
Kilgore	NE	42.9391	-100.9573
Kilgore	TX	32.3967	-94.86
Kilkenny	MN	44.3152	-93.574
Kill Devil Hills	NC	36.0171	-75.6714
Killbuck	OH	40.4961	-81.9823
Killdeer	ND	47.3688	-102.7462
Killeen	TX	31.0777	-97.732
Killen	AL	34.861	-87.5293
Killian	LA	30.3526	-90.5809
Killington	VT	43.6505	-72.7784
Killona	LA	29.9968	-90.4842
Kilmarnock	VA	37.7107	-76.3829
Kilmichael	MS	33.4405	-89.5603
Kiln	MS	30.4184	-89.4298
Kim	CO	37.2471	-103.3534
Kimball	MN	45.3143	-94.3008
Kimball	NE	41.2324	-103.6521
Kimball	SD	43.747	-98.9566
Kimball	TN	35.0469	-85.674
Kimball	WV	37.42	-81.5149
Kimballton	IA	41.6272	-95.0747
Kimberling	MO	36.648	-93.4242
Kimberly	AL	33.777	-86.8002
Kimberly	ID	42.5349	-114.3707
Kimberly	WI	44.2668	-88.338
Kimberly	WV	38.1408	-81.2967
Kimberton	PA	40.1321	-75.5737
Kimbolton	OH	40.1509	-81.5758
Kimmell	IN	41.394	-85.549
Kimmswick	MO	38.3658	-90.3643
Kinbrae	MN	43.8228	-95.4759
Kincaid	IL	39.5868	-89.4165
Kincaid	KS	38.0807	-95.1562
Kincaid	WV	38.0414	-81.2763
Kincheloe	MI	46.2688	-84.4568
Kincora	VA	39.039	-77.4366
Kinde	MI	43.9414	-82.9967
Kinder	LA	30.4831	-92.852
Kinderhook	IL	39.7038	-91.1526
Kinderhook	NY	42.3944	-73.7038
Kindred	ND	46.6494	-97.0169
King	CA	36.2163	-121.132
King	MO	40.0506	-94.5252
King	NC	36.2747	-80.3569
King	OR	45.4012	-122.8069
King	WI	44.3421	-89.1248
King Arthur Park	MT	45.6665	-111.1284
King Cove	AK	55.085	-162.3168
King George	VA	38.2794	-77.1843
King Lake	NE	41.3097	-96.3023
King Ranch Colony	MT	47.0572	-109.6362
King Salmon	AK	58.7352	-156.5285
King William	VA	37.6832	-77.0298
King and Queen Court House	VA	37.6652	-76.8778
King of Prussia	PA	40.096	-75.3791
Kingdom	MO	38.9473	-91.9354
Kingfield	ME	44.9545	-70.1645
Kingfisher	OK	35.8447	-97.9393
Kingman	AZ	35.217	-114.0105
Kingman	IN	39.9663	-87.2782
Kingman	KS	37.6477	-98.116
Kings	IL	42.0031	-89.107
Kings Bay Base	GA	30.7993	-81.5637
Kings Beach	CA	39.2475	-120.0199
Kings Grant	NC	34.2659	-77.861
Kings Mills	OH	39.3583	-84.2438
Kings Mountain	NC	35.2358	-81.3504
Kings Park	NY	40.887	-73.2456
Kings Park	VA	38.8022	-77.2393
Kings Park West	VA	38.8144	-77.2958
Kings Point	MT	47.7658	-114.1533
Kings Point	NY	40.8179	-73.7393
Kings Valley	OR	44.6985	-123.4269
Kingsburg	CA	36.5252	-119.5666
Kingsbury	IN	41.5302	-86.6972
Kingsbury	NV	38.9909	-119.8837
Kingsbury	TX	29.65	-97.8186
Kingsbury Colony	MT	48.3044	-112.4846
Kingsford	MI	45.8064	-88.1004
Kingsford Heights	IN	41.4784	-86.693
Kingsland	AR	33.858	-92.2978
Kingsland	GA	30.8461	-81.7909
Kingsland	TX	30.6661	-98.454
Kingsley	IA	42.5864	-95.9679
Kingsley	KY	38.2219	-85.6727
Kingsley	MI	44.5885	-85.5241
Kingsport	TN	36.5194	-82.5434
Kingston	AR	36.0567	-93.5147
Kingston	GA	34.232	-84.9445
Kingston	IA	40.9792	-91.0458
Kingston	IL	42.1011	-88.7632
Kingston	MA	41.9962	-70.7215
Kingston	MI	43.4128	-83.1863
Kingston	MN	45.1944	-94.3071
Kingston	MO	39.6426	-94.0384
Kingston	NJ	40.3815	-74.614
Kingston	NM	32.9173	-107.7096
Kingston	NV	39.2101	-117.0679
Kingston	NY	41.9301	-73.9968
Kingston	OH	39.4723	-82.912
Kingston	OK	34.0004	-96.7065
Kingston	PA	41.2648	-75.8866
Kingston	RI	41.4732	-71.5241
Kingston	TN	35.8727	-84.5045
Kingston	UT	38.2067	-112.1793
Kingston	WA	47.7944	-122.5062
Kingston	WI	43.6933	-89.1315
Kingston Estates	NJ	39.9181	-74.9902
Kingston Mines	IL	40.5584	-89.7711
Kingston Springs	TN	36.0819	-87.109
Kingstown	MD	39.2076	-76.0439
Kingstown	NC	35.3621	-81.6201
Kingstowne	VA	38.7629	-77.1439
Kingstree	SC	33.6672	-79.8287
Kingsville	MD	39.4519	-76.4303
Kingsville	MO	38.7436	-94.0708
Kingsville	OH	41.882	-80.675
Kingsville	TX	27.5092	-97.861
Kingvale	CA	39.321	-120.4383
Kingwood	WV	39.472	-79.6822
Kinloch	MO	38.7384	-90.325
Kinmundy	IL	38.7721	-88.8535
Kinnelon	NJ	40.982	-74.3859
Kinney	MN	47.5165	-92.7195
Kino Springs	AZ	31.3641	-110.8097
Kinross	IA	41.4591	-91.9873
Kinsey	AL	31.2963	-85.335
Kinsley	KS	37.9224	-99.4114
Kinsman	IL	41.1902	-88.57
Kinsman Center	OH	41.4527	-80.584
Kinston	AL	31.2196	-86.1701
Kinston	NC	35.2751	-77.5934
Kinta	OK	35.1198	-95.2382
Kiowa	CO	39.3437	-104.4579
Kiowa	KS	37.0174	-98.4848
Kiowa	OK	34.7233	-95.9029
Kipnuk	AK	59.9375	-164.0622
Kipp	KS	38.785	-97.4568
Kipton	OH	41.2666	-82.3043
Kirby	AR	34.2543	-93.6549
Kirby	OH	40.8135	-83.4194
Kirby	TX	29.4617	-98.3853
Kirby	WY	43.8033	-108.181
Kirbyville	MO	36.6294	-93.1568
Kirbyville	TX	30.6582	-93.9001
Kirk	CO	39.6145	-102.5914
Kirkersville	OH	39.9411	-82.5919
Kirkland	IL	42.0902	-88.8486
Kirkland	WA	47.6967	-122.2042
Kirklin	IN	40.1928	-86.3592
Kirkman	IA	41.7286	-95.2671
Kirkpatrick	OR	45.6796	-118.6499
Kirksville	MO	40.1982	-92.5746
Kirkville	IA	41.1423	-92.5036
Kirkville	MS	34.442	-88.4855
Kirkwood	CA	38.6893	-120.055
Kirkwood	IL	40.8678	-90.7483
Kirkwood	MO	38.5794	-90.4209
Kirkwood	PA	39.8471	-76.0834
Kiron	IA	42.1942	-95.3271
Kirtland	NM	36.7589	-108.3675
Kirtland	OH	41.5964	-81.3394
Kirtland AFB	NM	35.0478	-106.561
Kirtland Hills	OH	41.638	-81.3264
Kirvin	TX	31.7671	-96.33
Kirwin	KS	39.6698	-99.1218
Kiryas Joel	NY	41.3407	-74.1673
Kiskimere	PA	40.619	-79.5857
Kismet	KS	37.2045	-100.7017
Kissee Mills	MO	36.667	-93.0524
Kissimmee	FL	28.3028	-81.4178
Kistler	PA	40.377	-77.8654
Kistler	WV	37.7646	-81.8515
Kit Carson	CO	38.7628	-102.7955
Kite	GA	32.6915	-82.5124
Kitsap Lake	WA	47.5904	-122.7088
Kittanning	PA	40.8287	-79.5187
Kittery	ME	43.09	-70.7383
Kittery Point	ME	43.0938	-70.691
Kittitas	WA	46.9837	-120.4189
Kittredge	CO	39.6594	-105.3049
Kittrell	NC	36.2218	-78.4413
Kitty Hawk	NC	36.0701	-75.7172
Kitzmiller	MD	39.3892	-79.1833
Kivalina	AK	67.7269	-164.5356
Klagetoh	AZ	35.5	-109.5305
Klahr	PA	40.2978	-78.513
Klamath	CA	41.5729	-124.0556
Klamath Falls	OR	42.2188	-121.7787
Klawock	AK	55.5564	-133.0861
Klein	MT	46.3983	-108.5526
Kleindale	AZ	32.2681	-110.9146
Klemme	IA	43.0096	-93.6013
Klickitat	WA	45.818	-121.1626
Kline	SC	33.1247	-81.3425
Klingerstown	PA	40.6589	-76.6931
Klondike	MD	39.6102	-78.9631
Klondike Corner	NH	42.9596	-71.6364
Klukwan	AK	59.4019	-135.8826
Knapp	WI	44.9489	-92.0808
Knappa	OR	46.1708	-123.5798
Knierim	IA	42.4563	-94.4559
Knife River	MN	46.9489	-91.7842
Knightdale	NC	35.7917	-78.4965
Knights Ferry	CA	37.8212	-120.6691
Knights Landing	CA	38.798	-121.7174
Knightsen	CA	37.9624	-121.6486
Knightstown	IN	39.7955	-85.5308
Knightsville	IN	39.5254	-87.0891
Knik River	AK	61.4619	-149.0075
Knik-Fairview	AK	61.5076	-149.6226
Knippa	TX	29.3038	-99.6308
Knob Lick	MO	37.6785	-90.3679
Knob Noster	MO	38.7673	-93.5636
Knobel	AR	36.32	-90.6023
Knollcrest	CT	41.5012	-73.4669
Knollwood	IL	42.2846	-87.8793
Knollwood	TX	33.6893	-96.6185
Knottsville	KY	37.773	-86.9115
Knowles	OK	36.8729	-100.1924
Knowlton	WI	44.7182	-89.6804
Knox	IN	41.291	-86.6212
Knox	MO	40.1442	-92.0102
Knox	ND	48.3439	-99.6911
Knox	PA	41.2344	-79.5361
Knox	TX	33.4176	-99.8157
Knoxville	AR	35.3775	-93.3618
Knoxville	GA	32.7233	-83.9959
Knoxville	IA	41.3185	-93.1026
Knoxville	IL	40.9069	-90.2857
Knoxville	PA	41.9605	-77.4379
Knoxville	TN	35.9707	-83.9493
Ko Olina	HI	21.3378	-158.1186
Ko Vaya	AZ	32.0815	-111.8959
Kobuk	AK	66.9234	-156.9041
Kodiak	AK	57.7912	-152.4197
Kodiak Station	AK	57.7679	-152.5959
Kohatk	AZ	32.5783	-112.003
Kohler	WI	43.74	-87.7768
Kohls Ranch	AZ	34.3211	-111.0839
Kokhanok	AK	59.4121	-154.746
Kokomo	IN	40.464	-86.1273
Kokomo	MS	31.203	-89.9971
Koliganek	AK	59.6967	-157.2248
Koloa	HI	21.903	-159.4611
Komatke	AZ	33.2968	-112.1625
Konawa	OK	34.9579	-96.7538
Kongiganak	AK	59.9916	-162.847
Konterra	MD	39.0808	-76.8996
Koontz Lake	IN	41.4122	-86.4781
Koosharem	UT	38.5134	-111.8819
Kooskia	ID	46.1417	-115.9736
Kootenai	ID	48.3118	-116.5171
Koppel	PA	40.8359	-80.3183
Kopperl	TX	32.0699	-97.499
Kopperston	WV	37.7496	-81.5765
Kosciusko	MS	33.0582	-89.5894
Koshkonong	MO	36.5974	-91.646
Kosse	TX	31.3074	-96.6295
Kossuth	MS	34.8694	-88.6433
Kotlik	AK	63.0292	-163.5367
Kotzebue	AK	66.8771	-162.5035
Kountze	TX	30.3725	-94.3157
Kouts	IN	41.3172	-87.0266
Koyuk	AK	64.9411	-161.1455
Koyukuk	AK	64.9021	-157.6935
Kraemer	LA	29.8592	-90.6256
Krakow	WI	44.7585	-88.2611
Kramer	IN	40.339	-87.2851
Kramer	ND	48.691	-100.7077
Kramer	NE	40.5913	-96.8733
Kranzburg	SD	44.8889	-96.9093
Kratzerville	PA	40.8561	-76.8912
Kreamer	PA	40.7985	-76.9731
Krebs	OK	34.9298	-95.7186
Kremlin	MT	48.5706	-110.0861
Kremlin	OK	36.5466	-97.8323
Kremmling	CO	40.0565	-106.3782
Kress	TX	34.3658	-101.7484
Kronenwetter	WI	44.8199	-89.5887
Krotz Springs	LA	30.5294	-91.7549
Krugerville	TX	33.2775	-96.9898
Krum	TX	33.265	-97.2249
Krupp	WA	47.4105	-118.9887
Kualapuu	HI	21.155	-157.0642
Kukuihaele	HI	20.1213	-155.5625
Kula	HI	20.7681	-156.3345
Kulm	ND	46.3019	-98.9466
Kulpmont	PA	40.7954	-76.4721
Kulpsville	PA	40.2439	-75.3407
Kuna	ID	43.5248	-116.4036
Kunkle	OH	41.6359	-84.4942
Kupreanof	AK	56.8213	-132.9722
Kure Beach	NC	33.9993	-77.9076
Kurten	TX	30.79	-96.2761
Kurtistown	HI	19.586	-155.0713
Kuttawa	KY	37.0605	-88.1144
Kutztown	PA	40.5213	-75.7773
Kutztown University	PA	40.5104	-75.7844
Kwethluk	AK	60.7933	-161.431
Kwigillingok	AK	59.8776	-163.1773
Kykotsmovi	AZ	35.8102	-110.6568
Kyle	SD	43.4248	-102.1796
Kyle	TX	29.9941	-97.8833
Kylertown	PA	40.9989	-78.168
Kysorville	NY	42.6528	-77.7949
L'Anse	MI	46.7529	-88.4481
La Alianza	PR	18.395	-66.5975
La Bajada	NM	35.5565	-106.2436
La Barge	WY	42.2608	-110.1972
La Belle	MO	40.1162	-91.9153
La Blanca	TX	26.3048	-98.0286
La Boca	NM	36.9945	-107.6064
La Bolt	SD	45.049	-96.6752
La Carla	TX	26.4354	-98.7406
La Casita	TX	26.3371	-98.734
La Cañada Flintridge	CA	34.2097	-118.2001
La Center	KY	37.0749	-88.9751
La Center	WA	45.8605	-122.6757
La Chuparosa	TX	26.4037	-98.9268
La Cienega	NM	35.5794	-106.1131
La Clede	IL	38.8806	-88.7127
La Coma	TX	27.4991	-99.3035
La Coma Heights	TX	26.4393	-98.0747
La Conner	WA	48.3926	-122.4945
La Crescent	MN	43.8297	-91.305
La Crescenta-Montrose	CA	34.233	-118.2358
La Cresta	CA	35.3972	-118.9893
La Croft	OH	40.6468	-80.5998
La Crosse	FL	29.8501	-82.4026
La Crosse	IN	41.3178	-86.8898
La Crosse	KS	38.5318	-99.3095
La Crosse	VA	36.7014	-78.0945
La Crosse	WI	43.8247	-91.2246
La Cueva	NM	35.5776	-105.7339
La Cygne	KS	38.3478	-94.7618
La Dolores	PR	18.3726	-65.8547
La Due	MO	38.3125	-93.8777
La Escondida	TX	26.3806	-98.8737
La Esperanza	TX	26.4313	-98.8923
La Farge	WI	43.5782	-90.6383
La Fargeville	NY	44.1933	-75.9546
La Fayette	AL	32.8994	-85.4008
La Fayette	IL	41.1096	-89.9735
La Feria	TX	26.1538	-97.825
La Feria North	TX	26.1789	-97.8222
La Fermina	PR	18.1734	-65.8519
La Follette	TN	36.3717	-84.1256
La Fontaine	IN	40.6739	-85.722
La France	SC	34.6163	-82.7707
La Grande	OR	45.3245	-118.0869
La Grande	WA	46.8107	-122.2833
La Grange	CA	37.6635	-120.4631
La Grange	IL	41.8072	-87.8741
La Grange	KY	38.3973	-85.3768
La Grange	MO	40.0469	-91.5023
La Grange	NC	35.3065	-77.7899
La Grange	TN	35.0476	-89.2409
La Grange	TX	29.9126	-96.8763
La Grange Park	IL	41.8308	-87.8723
La Grulla	TX	26.2713	-98.6486
La Habra	CA	33.9279	-117.9516
La Habra Heights	CA	33.959	-117.949
La Hacienda	NM	32.206	-107.7251
La Harpe	IL	40.5848	-90.9695
La Harpe	KS	37.9164	-95.303
La Homa	TX	26.2796	-98.3575
La Honda	CA	37.3177	-122.2584
La Huerta	NM	32.4488	-104.2224
La Jara	CO	37.2735	-105.9597
La Jara	NM	36.1055	-106.9419
La Joya	NM	34.345	-106.8467
La Joya	TX	26.2579	-98.4764
La Junta	CO	37.9794	-103.5473
La Junta Gardens	CO	38.0013	-103.5549
La Liga	PR	18.2893	-66.0508
La Loma de Falcon	TX	26.5368	-99.096
La Luisa	PR	18.4488	-66.5078
La Luz	NM	32.9716	-105.9397
La Madera	NM	35.2345	-106.334
La Marque	TX	29.3698	-94.9942
La Mesa	CA	32.7695	-117.0219
La Mesa	NM	32.1244	-106.709
La Mesilla	NM	35.9419	-106.0641
La Minita	TX	26.5023	-99.0735
La Mirada	CA	33.902	-118.009
La Moca Ranch	TX	27.9032	-99.5105
La Moille	IL	41.5304	-89.2843
La Monte	MO	38.7717	-93.4239
La Motte	IA	42.2956	-90.6233
La Palma	CA	33.8506	-118.0396
La Paloma	TX	26.052	-97.6553
La Paloma Addition	TX	28.017	-97.5009
La Paloma Ranchettes	TX	26.3148	-98.623
La Paloma-Lost Creek	TX	27.7195	-97.7392
La Parguera	PR	17.9749	-67.0459
La Paz	IN	41.4562	-86.3081
La Paz Valley	AZ	33.5582	-114.2435
La Pica	PR	18.4652	-66.8619
La Pine	OR	43.6868	-121.4853
La Plant	SD	45.1282	-100.6409
La Plata	MD	38.5435	-76.9698
La Plata	MO	40.024	-92.4908
La Plata	NM	36.8964	-108.2008
La Platte	NE	41.0723	-95.9265
La Playa	PR	18.2856	-67.1888
La Plena	PR	18.0412	-66.2063
La Porte	CA	39.6725	-120.9852
La Porte	IA	42.3138	-92.1909
La Porte	IN	41.6061	-86.7137
La Porte	TX	29.6674	-95.0491
La Prairie	IL	40.1473	-91.0024
La Prairie	MN	47.23	-93.4914
La Presa	CA	32.7123	-117.0037
La Presa	TX	27.3995	-99.4325
La Pryor	TX	28.9491	-99.8479
La Puebla	NM	35.9882	-106.0006
La Puente	CA	34.0323	-117.9535
La Puerta	TX	26.3468	-98.7506
La Quinta	CA	33.6461	-116.2753
La Riviera	CA	38.5685	-121.355
La Rose	IL	40.9787	-89.235
La Rosita	TX	26.4017	-98.9321
La Rue	OH	40.5781	-83.3821
La Russell	MO	37.1402	-94.0609
La Sal	UT	38.3011	-109.2657
La Salle	CO	40.3486	-104.7061
La Salle	MN	44.0711	-94.5713
La Selva Beach	CA	36.9274	-121.8444
La Tierra	NM	35.7473	-106.0309
La Tina Ranch	TX	26.2007	-97.481
La Tour	MO	38.6356	-94.1005
La Union	NM	31.9508	-106.6621
La Vale	MD	39.6716	-78.8268
La Valle	WI	43.5827	-90.1302
La Vergne	TN	36.0222	-86.5594
La Verkin	UT	37.2315	-113.2506
La Verne	CA	34.1205	-117.7699
La Vernia	TX	29.3531	-98.1258
La Veta	CO	37.5086	-105.0085
La Victoria	TX	26.3478	-98.6295
La Villa	TX	26.2963	-97.9269
La Villita	NM	36.1012	-106.0555
La Vina	CA	36.8799	-120.1148
La Vista	NE	41.1818	-96.0682
La Ward	TX	28.8464	-96.4649
La Yuca	PR	18.0727	-66.6077
LaBarque Creek	MO	38.417	-90.6799
LaBelle	FL	26.721	-81.4525
LaCoste	TX	29.31	-98.8111
LaCrosse	WA	46.7955	-117.9178
LaFayette	GA	34.7088	-85.2815
LaFayette	KY	36.6602	-87.6581
LaGrange	AR	34.6558	-90.7347
LaGrange	GA	33.027	-85.0383
LaGrange	OH	41.2404	-82.1135
LaGrange	WY	41.6386	-104.163
LaMoure	ND	46.3574	-98.2965
LaPlace	IL	39.7975	-88.7145
LaSalle	IL	41.3352	-89.0972
Labadieville	LA	29.8246	-90.9526
Labette	KS	37.23	-95.1835
Labish	OR	45.0191	-122.9736
Laboratory	PA	40.1514	-80.2147
Lac La Belle	WI	43.1455	-88.5173
Lac du Flambeau	WI	45.9623	-89.8969
Lacassine	LA	30.2331	-92.9208
Lacey	AR	33.4503	-91.8496
Lacey	WA	47.0431	-122.7982
Laceyville	PA	41.6459	-76.1587
Lackawanna	NY	42.8184	-78.8328
Lackland AFB	TX	29.3866	-98.6179
Laclede	ID	48.1671	-116.7516
Laclede	MO	39.7874	-93.1697
Lacomb	OR	44.5844	-122.7417
Lacombe	LA	30.3141	-89.9306
Lacon	IL	41.0229	-89.4063
Lacona	IA	41.1901	-93.3851
Lacona	NY	43.6427	-76.0661
Laconia	IN	38.0318	-86.0855
Laconia	NH	43.5765	-71.4823
Lacoochee	FL	28.4661	-82.1704
Lacy-Lakeview	TX	31.6312	-97.1051
Ladd	IL	41.381	-89.2148
Laddonia	MO	39.2428	-91.6426
Ladera	CA	37.3999	-122.199
Ladera Heights	CA	33.9968	-118.37
Ladera Ranch	CA	33.5491	-117.6417
Ladoga	IN	39.9166	-86.799
Ladonia	AL	32.4597	-85.0904
Ladonia	TX	33.4284	-95.9482
Ladora	IA	41.7557	-92.1859
Ladson	SC	33.0092	-80.1077
Ladue	MO	38.6364	-90.3851
Lady Lake	FL	28.9198	-81.9328
Ladysmith	WI	45.461	-91.0976
Lafayette	CA	37.891	-122.1195
Lafayette	CO	39.9948	-105.0997
Lafayette	IN	40.3994	-86.8628
Lafayette	LA	30.2056	-92.0281
Lafayette	MN	44.4471	-94.3927
Lafayette	OH	39.9408	-83.4055
Lafayette	OR	45.2469	-123.1119
Lafayette	TN	36.524	-86.0306
Lafayette	VA	37.2334	-80.2046
Lafe	AR	36.2092	-90.5043
Lafferty	OH	40.1166	-81.022
Lafitte	LA	29.7109	-90.0968
Laflin	PA	41.2898	-75.7944
Lafontaine	KS	37.3998	-95.8424
Lafourche Crossing	LA	29.7675	-90.7697
Lago	TX	26.0876	-97.6127
Lago Vista	TX	30.4526	-97.991
Lagrange	IN	41.6482	-85.4181
Lagro	IN	40.8417	-85.7279
Laguna	NM	35.0474	-107.4017
Laguna Beach	CA	33.5434	-117.7618
Laguna Beach	FL	30.2547	-85.9511
Laguna Heights	TX	26.0808	-97.2593
Laguna Hills	CA	33.5912	-117.6976
Laguna Niguel	CA	33.5287	-117.7013
Laguna Park	TX	31.8643	-97.3834
Laguna Seca	TX	26.2793	-97.9262
Laguna Vista	TX	26.1059	-97.2963
Laguna Woods	CA	33.6121	-117.7303
Lagunitas-Forest Knolls	CA	38.018	-122.6913
Lahaina	HI	20.886	-156.6662
Lahoma	OK	36.388	-98.0903
Laie	HI	21.6455	-157.9229
Laingsburg	MI	42.8906	-84.3504
Laird	CO	40.0818	-102.1019
Lajas	PR	18.0429	-67.0571
Lake	AR	35.8194	-90.4539
Lake	CA	41.6453	-120.2221
Lake	CO	38.0216	-107.3107
Lake	FL	30.1886	-82.6422
Lake	GA	33.6065	-84.3412
Lake	IA	42.2677	-94.7311
Lake	IL	39.7536	-88.7186
Lake	IN	41.1308	-87.439
Lake	KS	37.357	-98.8279
Lake	MI	44.3297	-85.2085
Lake	MN	44.4457	-92.2809
Lake	MS	32.33	-89.3144
Lake	PA	42.0177	-80.3463
Lake	SC	33.8677	-79.7539
Lake	SD	45.7248	-97.414
Lake	TX	28.0831	-97.8826
Lake Alfred	FL	28.1068	-81.7235
Lake Almanor Country Club	CA	40.2578	-121.147
Lake Almanor Peninsula	CA	40.2812	-121.1345
Lake Almanor West	CA	40.2336	-121.2021
Lake Aluma	OK	35.5315	-97.4474
Lake Andes	SD	43.156	-98.5373
Lake Angelus	MI	42.6917	-83.3255
Lake Ann	MI	44.727	-85.8469
Lake Annette	MO	38.6537	-94.5058
Lake Arbor	MD	38.9096	-76.8302
Lake Arrowhead	CA	34.254	-117.1781
Lake Arrowhead	ME	43.6617	-70.742
Lake Arrowhead	MO	39.4841	-94.3172
Lake Arrowhead	WI	44.2036	-89.8446
Lake Arthur	LA	30.08	-92.6774
Lake Arthur	NM	32.9994	-104.3637
Lake Arthur Estates	PA	40.9616	-80.1483
Lake Barcroft	VA	38.8516	-77.1587
Lake Barrington	IL	42.2102	-88.1695
Lake Belvedere Estates	FL	26.6907	-80.1352
Lake Benton	MN	44.2622	-96.2993
Lake Bluff	IL	42.2827	-87.8523
Lake Bosworth	WA	48.0555	-121.982
Lake Bridgeport	TX	33.2073	-97.831
Lake Bronson	MN	48.7324	-96.6649
Lake Brownwood	TX	31.8169	-99.1059
Lake Bruce	IN	41.0735	-86.4652
Lake Bryan	TX	30.7143	-96.4693
Lake Buckhorn	OH	40.4724	-81.91
Lake Buena Vista	FL	28.3773	-81.5248
Lake Bungee	CT	41.9565	-72.069
Lake Butler	FL	28.4828	-81.5387
Lake California	CA	40.3584	-122.2088
Lake Camelot	IL	40.6351	-89.753
Lake Camelot	WI	44.2128	-89.763
Lake Carmel	NY	41.4627	-73.6633
Lake Caroline	VA	37.9873	-77.5195
Lake Carroll	IL	42.1706	-89.8647
Lake Cassidy	WA	48.066	-122.0824
Lake Catherine	IL	42.4834	-88.1254
Lake Cavanaugh	WA	48.3168	-122.0107
Lake Chaffee	CT	41.938	-72.197
Lake Charles	LA	30.199	-93.2108
Lake Cherokee	TX	32.3602	-94.6501
Lake Cicott	IN	40.7659	-86.5369
Lake Clarke Shores	FL	26.6456	-80.0753
Lake Colorado	TX	32.3465	-100.9375
Lake Como	NJ	40.17	-74.0249
Lake Crystal	MN	44.1054	-94.2191
Lake Dalecarlia	IN	41.3376	-87.4028
Lake Dallas	TX	33.1278	-97.0228
Lake Darby	OH	39.9622	-83.2196
Lake Davis	CA	39.8524	-120.4584
Lake Delta	NY	43.2868	-75.4691
Lake Delton	WI	43.592	-89.7831
Lake Don Pedro	CA	37.6414	-120.3644
Lake Dunlap	TX	29.6653	-98.0816
Lake Eliza	IN	41.4291	-87.1817
Lake Ellsworth Addition	OK	34.8368	-98.3213
Lake Elmo	MN	44.9878	-92.9097
Lake Elsinore	CA	33.686	-117.3354
Lake Erie Beach	NY	42.6242	-79.0786
Lake Everett	IN	41.1575	-85.3156
Lake Fenton	MI	42.8452	-83.7111
Lake Forest	CA	33.6549	-117.6758
Lake Forest	IL	42.2353	-87.8573
Lake Forest Park	WA	47.7589	-122.2917
Lake Geneva	WI	42.5833	-88.4285
Lake George	MN	47.1788	-94.9724
Lake George	NY	43.4259	-73.7152
Lake Gogebic	MI	46.5804	-89.6048
Lake Goodwin	WA	48.1354	-122.2762
Lake Grove	NY	40.8578	-73.1168
Lake Hallie	WI	44.8917	-91.4203
Lake Hamilton	AR	34.4296	-93.0764
Lake Hamilton	FL	28.0492	-81.6269
Lake Harbor	FL	26.6885	-80.8079
Lake Hart	FL	28.3813	-81.2318
Lake Havasu	AZ	34.4998	-114.3109
Lake Helen	FL	28.9839	-81.2311
Lake Henry	MN	45.462	-94.7965
Lake Heritage	PA	39.8079	-77.1842
Lake Hiawatha	NJ	40.8815	-74.3826
Lake Holiday	IL	41.6201	-88.6649
Lake Holiday	IN	39.9635	-86.9599
Lake Holiday	VA	39.3075	-78.3252
Lake Holiday Hideaway	IN	39.9934	-87.3091
Lake Holm	WA	47.3064	-122.1299
Lake Hopatcong	NJ	40.9596	-74.6095
Lake Hughes	CA	34.6824	-118.4519
Lake Huntington	NY	41.68	-74.9942
Lake Isabella	CA	35.6371	-118.4826
Lake Isabella	MI	43.6441	-85.0048
Lake Ivanhoe	WI	42.5792	-88.336
Lake Jackson	TX	29.0509	-95.4512
Lake Junaluska	NC	35.5302	-82.9728
Lake Ka-Ho	IL	39.097	-89.7461
Lake Kathryn	FL	28.9981	-81.4884
Lake Katrine	NY	41.9852	-73.9898
Lake Kerr	FL	29.3492	-81.7924
Lake Ketchum	WA	48.2858	-122.3465
Lake Kiowa	TX	33.5707	-97.0131
Lake Koshkonong	WI	42.8605	-88.9401
Lake Lafayette	MO	38.9492	-93.9681
Lake Lakengren	OH	39.687	-84.6888
Lake Land'Or	VA	38.0175	-77.5532
Lake Latonka	PA	41.2819	-80.1859
Lake LeAnn	MI	42.057	-84.4304
Lake Leelanau	MI	44.9807	-85.7164
Lake Lillian	MN	44.9459	-94.88
Lake Linden	MI	47.1955	-88.4057
Lake Lindsey	FL	28.6323	-82.3617
Lake Lorelei	OH	39.1906	-83.971
Lake Lorraine	FL	30.4406	-86.5654
Lake Lorraine	WI	42.7304	-88.7403
Lake Los Angeles	CA	34.6098	-117.8303
Lake Lotawana	MO	38.9038	-94.2584
Lake Louise	AK	62.3016	-146.5402
Lake Lure	NC	35.4484	-82.2022
Lake Luzerne	NY	43.3299	-73.8435
Lake Mack-Forest Hills	FL	29.0005	-81.4063
Lake Madison	SD	43.9551	-97.0266
Lake Magdalene	FL	28.0817	-82.4842
Lake Marcel-Stillwater	WA	47.6951	-121.9151
Lake Mary	FL	28.7591	-81.3328
Lake Mary Jane	FL	28.379	-81.1702
Lake Mary Ronan	MT	47.9172	-114.3791
Lake Mathews	CA	33.825	-117.3683
Lake McMurray	WA	48.3193	-122.2333
Lake Meade	PA	39.9842	-77.0374
Lake Medina Shores	TX	29.638	-98.9915
Lake Meredith Estates	TX	35.6639	-101.6027
Lake Michigan Beach	MI	42.2052	-86.3769
Lake Mills	IA	43.4171	-93.5316
Lake Mills	WI	43.0776	-88.9064
Lake Milton	OH	41.094	-80.9758
Lake Minchumina	AK	63.7903	-152.4618
Lake Mohawk	NJ	41.013	-74.6715
Lake Mohawk	OH	40.661	-81.1926
Lake Mohegan	NY	41.3188	-73.8481
Lake Montezuma	AZ	34.6369	-111.8009
Lake Monticello	VA	37.9198	-78.3319
Lake Morton-Berrydale	WA	47.3328	-122.104
Lake Murray of Richland	SC	34.1207	-81.2654
Lake Mystic	FL	30.3916	-84.9913
Lake Nacimiento	CA	35.731	-120.8695
Lake Nebagamon	WI	46.4977	-91.7044
Lake Norden	SD	44.5801	-97.2116
Lake Norman of Catawba	NC	35.5984	-80.9875
Lake Norman of Iredell	NC	35.5443	-80.9299
Lake Odessa	MI	42.7829	-85.1375
Lake Orion	MI	42.7837	-83.2443
Lake Oswego	OR	45.4136	-122.7
Lake Ozark	MO	38.2009	-92.63
Lake Panasoffkee	FL	28.7843	-82.1231
Lake Panorama	IA	41.7215	-94.404
Lake Park	FL	26.8001	-80.0675
Lake Park	GA	30.6856	-83.1877
Lake Park	IA	43.4469	-95.3249
Lake Park	MN	46.8836	-96.0976
Lake Park	NC	35.0845	-80.6344
Lake Petersburg	IL	39.9843	-89.8562
Lake Placid	FL	27.3026	-81.3715
Lake Placid	NY	44.2842	-73.9864
Lake Pocotopaug	CT	41.602	-72.5018
Lake Poinsett	SD	44.5725	-97.1084
Lake Point	UT	40.6834	-112.2656
Lake Preston	SD	44.3617	-97.376
Lake Providence	LA	32.802	-91.1752
Lake Quivira	KS	39.0402	-94.7685
Lake Ridge	VA	38.687	-77.3058
Lake Ripley	WI	43.0086	-88.9903
Lake Riverside	CA	33.5187	-116.8121
Lake Roberts	NM	33.0314	-108.1688
Lake Roberts Heights	NM	33.0271	-108.1381
Lake Roesiger	WA	47.9755	-121.9051
Lake Ronkonkoma	NY	40.8303	-73.1133
Lake Royale	NC	35.9649	-78.1922
Lake San Marcos	CA	33.1224	-117.2086
Lake Santee	IN	39.4103	-85.3077
Lake Santeetlah	NC	35.364	-83.8664
Lake Sarasota	FL	27.2947	-82.4332
Lake Secession	SC	34.2899	-82.5857
Lake Seneca	OH	41.6658	-84.6472
Lake Shastina	CA	41.5231	-122.3764
Lake Sherwood	CA	34.1318	-118.8847
Lake Sherwood	WI	44.2063	-89.7881
Lake Shore	MD	39.092	-76.4896
Lake Shore	MN	46.5043	-94.3665
Lake Shore	UT	40.1294	-111.7362
Lake Shore	WA	45.6911	-122.6912
Lake St. Clair	MO	38.3229	-90.9992
Lake St. Croix Beach	MN	44.9245	-92.7661
Lake St. Louis	MO	38.7799	-90.7856
Lake Station	IN	41.5767	-87.2529
Lake Stevens	WA	48.0034	-122.0968
Lake Stickney	WA	47.8758	-122.2528
Lake Success	NY	40.7639	-73.7111
Lake Summerset	IL	42.454	-89.3901
Lake Sumner	NM	34.6236	-104.4022
Lake Tanglewood	TX	35.056	-101.7819
Lake Tansi	TN	35.8703	-85.0606
Lake Tapawingo	MO	39.0224	-94.3139
Lake Tapps	WA	47.2307	-122.1712
Lake Tekakwitha	MO	38.4412	-90.7181
Lake Telemark	NJ	40.9598	-74.4977
Lake Timberline	MO	37.9974	-90.5499
Lake Tomahawk	OH	40.7614	-80.5963
Lake Tomahawk	WI	45.8092	-89.5774
Lake Valley	NM	36.0901	-108.1642
Lake Victoria	MI	42.9179	-84.38
Lake View	AL	33.2883	-87.1327
Lake View	AR	34.4212	-90.8133
Lake View	IA	42.302	-95.0358
Lake View	IN	39.4814	-85.2483
Lake View	SC	34.3408	-79.1664
Lake View	TX	29.4591	-100.9534
Lake Viking	MO	39.9322	-94.0667
Lake Villa	IL	42.4176	-88.0826
Lake Waccamaw	NC	34.3182	-78.5112
Lake Waconda	NE	40.8406	-95.858
Lake Wales	FL	27.9207	-81.5995
Lake Wallenpaupack Estates	PA	41.364	-75.3273
Lake Waukomis	MO	39.2327	-94.6378
Lake Waynoka	OH	38.94	-83.7807
Lake Wazeecha	WI	44.3709	-89.7492
Lake Wilderness	VA	38.3041	-77.7265
Lake Wildwood	CA	39.2332	-121.1977
Lake Wilson	MN	43.9954	-95.9546
Lake Winnebago	MO	38.8213	-94.3614
Lake Winola	PA	41.5153	-75.8485
Lake Wisconsin	WI	43.3647	-89.596
Lake Wissota	WI	44.926	-91.2896
Lake Worth	TX	32.813	-97.4305
Lake Worth Beach	FL	26.6197	-80.0587
Lake Wylie	SC	35.0985	-81.0722
Lake Wynonah	PA	40.5911	-76.1704
Lake Zurich	IL	42.195	-88.0877
Lake in the Hills	IL	42.1794	-88.3155
Lake of the Pines	CA	39.0387	-121.0613
Lake of the Woods	AZ	34.1526	-109.9943
Lake of the Woods	CA	34.8271	-118.9973
Lake of the Woods	IL	40.2052	-88.3746
Lake of the Woods	IN	41.4223	-86.2232
Lake of the Woods	VA	38.3338	-77.7565
Lakefield	MN	43.678	-95.1695
Lakehead	CA	40.9034	-122.3997
Lakehills	TX	29.6271	-98.9426
Lakehurst	NJ	40.0131	-74.3204
Lakeland	CA	33.649	-117.3668
Lakeland	FL	28.0555	-81.9548
Lakeland	GA	31.0408	-83.0747
Lakeland	MN	44.9532	-92.7666
Lakeland	NY	43.0909	-76.2426
Lakeland	TN	35.2628	-89.725
Lakeland Highlands	FL	27.9574	-81.9511
Lakeland North	WA	47.3373	-122.2824
Lakeland Shores	MN	44.9495	-92.7624
Lakeland South	WA	47.2761	-122.2847
Lakeline	OH	41.6595	-81.4545
Lakemont	PA	40.4642	-78.3928
Lakemoor	IL	42.3389	-88.2027
Lakemore	OH	41.0227	-81.4234
Lakeport	CA	39.0383	-122.9226
Lakeport	MI	43.1069	-82.4934
Lakeport	TX	32.4051	-94.7102
Lakeridge	NV	39.0382	-119.9428
Lakes East	CT	41.3307	-73.4925
Lakes West	CT	41.3363	-73.5119
Lakes of the Four Seasons	IN	41.4037	-87.2214
Lakes of the North	MI	44.93	-84.8851
Lakeshire	MO	38.5399	-90.3384
Lakeshore	LA	32.5349	-92.0338
Lakeshore Gardens-Hidden Acres	TX	28.127	-97.8698
Lakeshore Resort	IN	39.5132	-85.021
Lakeside	CA	32.8566	-116.9042
Lakeside	CO	39.7791	-105.0578
Lakeside	FL	30.1365	-81.7692
Lakeside	IA	42.6174	-95.1774
Lakeside	MO	38.2041	-92.6214
Lakeside	MT	48.0183	-114.2319
Lakeside	OH	41.5409	-82.7534
Lakeside	OK	34.7989	-98.3811
Lakeside	OR	43.5845	-124.1719
Lakeside	PA	41.8624	-75.6483
Lakeside	TX	32.8208	-97.4794
Lakeside	VA	37.6131	-77.4771
Lakeside Park	KY	39.0342	-84.5668
Lakeside Woods	CT	41.5548	-73.484
Lakeside-Beebe Run	NJ	39.4522	-75.2498
Lakesite	TN	35.2027	-85.1412
Laketon	IN	40.9812	-85.84
Laketown	UT	41.8293	-111.3327
Lakeview	AL	34.3917	-85.9756
Lakeview	AR	36.3739	-92.5387
Lakeview	CA	33.8285	-117.1233
Lakeview	GA	34.9771	-85.2536
Lakeview	LA	32.5238	-93.8298
Lakeview	MI	43.4431	-85.2669
Lakeview	MS	34.988	-90.1365
Lakeview	MT	44.6021	-111.8124
Lakeview	NE	41.4991	-97.3737
Lakeview	NY	40.6777	-73.6497
Lakeview	OH	40.4877	-83.9307
Lakeview	OR	42.1914	-120.3525
Lakeview	TX	34.6728	-100.6972
Lakeview	WA	47.3755	-119.5043
Lakeview Colony	SD	43.2202	-98.4564
Lakeview Estates	GA	33.705	-84.0377
Lakeview Heights	KY	38.152	-83.5043
Lakeview North	WY	42.097	-104.9586
Lakeville	CT	41.9621	-73.4433
Lakeville	IN	41.5285	-86.2754
Lakeville	MN	44.6761	-93.2517
Lakeville	NY	42.8368	-77.7032
Lakeway	TX	30.355	-97.9863
Lakewood	CA	33.8471	-118.1219
Lakewood	CO	39.6989	-105.1176
Lakewood	IL	42.2245	-88.3867
Lakewood	IN	39.3965	-87.302
Lakewood	NJ	40.094	-74.2115
Lakewood	NY	42.0991	-79.3201
Lakewood	OH	41.4833	-81.8011
Lakewood	SC	33.8341	-80.3489
Lakewood	TX	33.1361	-96.9765
Lakewood	WA	47.1641	-122.5281
Lakewood	WI	45.3006	-88.5145
Lakewood Club	MI	43.3762	-86.2526
Lakewood Park	FL	27.539	-80.3872
Lakewood Park	TN	35.6486	-86.1354
Lakewood Ranch	FL	27.4235	-82.3867
Lakewood Shores	IL	41.2801	-88.1428
Lakin	KS	37.94	-101.2584
Lakota	IA	43.3786	-94.0963
Lakota	ND	48.0429	-98.3468
Lamar	AR	35.4444	-93.3947
Lamar	CO	38.076	-102.6147
Lamar	MO	37.4939	-94.2784
Lamar	MS	34.9122	-89.3151
Lamar	NE	40.5725	-101.9793
Lamar	OK	35.0942	-96.1248
Lamar	PA	41.01	-77.5234
Lamar	SC	34.1695	-80.0651
Lamar	TX	28.1403	-96.9878
Lamar Heights	MO	37.4944	-94.2934
Lamb	IN	38.6927	-85.1974
Lambert	MO	37.0938	-89.5548
Lambert	MS	34.2006	-90.2845
Lambert	OK	36.6832	-98.4237
Lamberton	MN	44.2306	-95.2676
Lambertville	MI	41.7451	-83.6218
Lambertville	NJ	40.3686	-74.943
Lamboglia	PR	17.9848	-65.9858
Lambs Grove	IA	41.7008	-93.0793
Lame Deer	MT	45.6177	-106.6134
Lamesa	TX	32.7333	-101.9538
Lamington	NJ	40.6717	-74.7063
Lamkin	TX	31.8242	-98.262
Lamoille	NV	40.7239	-115.4789
Lamoni	IA	40.6196	-93.9305
Lamont	CA	35.2651	-118.916
Lamont	FL	30.3797	-83.8134
Lamont	IA	42.5986	-91.6404
Lamont	MI	43.017	-85.9105
Lamont	OK	36.6913	-97.5583
Lamont	WA	47.2007	-117.9049
Lampasas	TX	31.064	-98.1828
Lampeter	PA	39.9936	-76.2453
Lamy	NM	35.4855	-105.8863
Lanagan	MO	36.6061	-94.4517
Lanai	HI	20.8279	-156.9147
Lanare	CA	36.4377	-119.9322
Lanark	IL	42.1019	-89.8334
Lancaster	CA	34.6936	-118.1753
Lancaster	KS	39.5712	-95.3037
Lancaster	KY	37.617	-84.5818
Lancaster	MN	48.8582	-96.8014
Lancaster	MO	40.5263	-92.5317
Lancaster	NH	44.4886	-71.5742
Lancaster	NY	42.9006	-78.6688
Lancaster	OH	39.7252	-82.6052
Lancaster	PA	40.0421	-76.301
Lancaster	SC	34.7261	-80.779
Lancaster	TX	32.5962	-96.7738
Lancaster	VA	37.7601	-76.4487
Lancaster	WI	42.8473	-90.7065
Lance Creek	WY	43.0447	-104.6638
Land O' Lakes	FL	28.2083	-82.4458
Landa	ND	48.8959	-100.912
Landen	OH	39.3171	-84.2763
Lander	WY	42.8313	-108.7599
Landess	IN	40.6126	-85.5593
Landfall	MN	44.95	-92.9774
Landing	NJ	40.9069	-74.662
Landingville	PA	40.6232	-76.1227
Landis	NC	35.5496	-80.6105
Landisburg	PA	40.343	-77.3056
Landisville	PA	40.0901	-76.4053
Landmark	AR	34.6104	-92.316
Landover	MD	38.9244	-76.8876
Landover Hills	MD	38.9425	-76.8945
Landrum	SC	35.1751	-82.1857
Landusky	MT	47.8983	-108.6197
Lane	IL	40.122	-88.8558
Lane	KS	38.44	-95.0821
Lane	OK	34.2999	-95.9896
Lane	SC	33.5251	-79.8797
Lane	SD	44.0697	-98.4246
Lanesboro	IA	42.1825	-94.6898
Lanesboro	MN	43.7151	-91.9702
Lanesboro	PA	41.9637	-75.5762
Lanesville	IN	38.2394	-85.9821
Lanett	AL	32.8586	-85.2078
Langdon	KS	37.8532	-98.3242
Langdon	ND	48.7622	-98.3753
Langdon Place	KY	38.2866	-85.5849
Langeloth	PA	40.3631	-80.4137
Langford	SD	45.6023	-97.8302
Langhorne	PA	40.1775	-74.9234
Langhorne Manor	PA	40.166	-74.9183
Langley	OK	36.4803	-95.0572
Langley	SC	33.5152	-81.835
Langley	WA	48.0375	-122.4071
Langley Park	MD	38.9895	-76.9807
Langleyville	IL	39.5611	-89.3603
Langlois	OR	42.9259	-124.4532
Langston	AL	34.5451	-86.0934
Langston	OK	35.9313	-97.2794
Lanham	MD	38.9621	-76.8392
Lankin	ND	48.3147	-97.9203
Lannon	WI	43.1572	-88.1582
Lansdale	PA	40.2417	-75.2812
Lansdowne	MD	39.2356	-76.6646
Lansdowne	PA	39.9408	-75.276
Lansdowne	VA	39.0853	-77.4837
Lanse	PA	40.9611	-78.1157
Lansford	ND	48.627	-101.3759
Lansford	PA	40.833	-75.8844
Lansing	IA	43.3598	-91.2229
Lansing	IL	41.565	-87.546
Lansing	KS	39.2426	-94.8963
Lansing	MI	42.7143	-84.5609
Lansing	MN	43.7477	-92.9657
Lansing	NC	36.4995	-81.5096
Lansing	NY	42.4901	-76.4865
Lansing	OH	40.0761	-80.7924
Lantana	FL	26.5834	-80.0554
Lantana	TX	33.0934	-97.119
Lantry	SD	45.0184	-101.4329
Laona	WI	45.5597	-88.6697
Laotto	IN	41.291	-85.199
Lapeer	MI	43.0451	-83.3267
Lapel	IN	40.0334	-85.8406
Laplace	LA	30.0722	-90.477
Lapoint	UT	40.4042	-109.797
Laporte	CO	40.6377	-105.1436
Laporte	MN	47.2147	-94.7574
Laporte	PA	41.4171	-76.4924
Lapwai	ID	46.4037	-116.8042
Laramie	WY	41.306	-105.6086
Larch Way	WA	47.8429	-122.2527
Larchmont	NY	40.926	-73.752
Larchwood	IA	43.4546	-96.4363
Laredo	MO	40.0261	-93.448
Laredo	MT	48.4303	-109.886
Laredo	TX	27.5604	-99.4892
Laredo Ranchettes	TX	27.4914	-99.3598
Laredo Ranchettes West	TX	27.49	-99.3701
Lares	PR	18.2968	-66.8834
Largo	FL	27.9059	-82.7672
Largo	MD	38.8803	-76.8293
Larimore	ND	47.9091	-97.627
Larke	PA	40.4249	-78.2086
Larkfield-Wikiup	CA	38.513	-122.7536
Larkspur	CA	37.9405	-122.5302
Larkspur	CO	39.2296	-104.8857
Larksville	PA	41.264	-75.9309
Larned	KS	38.1834	-99.1013
Larose	LA	29.5652	-90.3762
Larrabee	IA	42.8615	-95.5447
Larsen Bay	AK	57.5299	-154.0012
Larson	ND	48.8916	-102.8626
Larwill	IN	41.1793	-85.6239
Las Animas	CO	38.0697	-103.2232
Las Campanas	NM	35.7158	-106.0581
Las Carolinas	PR	18.2538	-66.0643
Las Croabas	PR	18.3677	-65.6306
Las Cruces	NM	32.3264	-106.7897
Las Flores	CA	33.5838	-117.6237
Las Gaviotas	PR	18.4368	-66.1907
Las Haciendas	TX	27.6315	-99.1987
Las Lomas	CA	36.8688	-121.7316
Las Lomas	TX	26.3638	-98.7746
Las Lomitas	TX	27.3378	-98.6629
Las Maravillas	NM	34.7349	-106.665
Las Marías	PR	18.2546	-66.9869
Las Nutrias	NM	34.4698	-106.7708
Las Ochenta	PR	17.9839	-66.3177
Las Ollas	PR	18.0147	-66.4212
Las Palmas	TX	26.9516	-99.276
Las Palmas II	TX	26.2017	-97.7376
Las Palomas	NM	33.0589	-107.2982
Las Piedras	PR	18.1787	-65.8711
Las Pilas	TX	27.6815	-99.1832
Las Quintas Fronterizas	TX	28.6902	-100.4683
Las Tusas	NM	35.2731	-108.1264
Las Vegas	NM	35.6048	-105.217
Las Vegas	NV	36.2335	-115.264
Lasana	TX	26.2596	-97.6934
Lasara	TX	26.4638	-97.9087
Lashmeet	WV	37.4228	-81.1967
Lasker	NC	36.3502	-77.3057
Lassalle	PR	18.3856	-67.0616
Lastrup	MN	46.0398	-94.0618
Latah	WA	47.2821	-117.1558
Latexo	TX	31.3914	-95.4752
Latham	IL	39.967	-89.1623
Latham	KS	37.5356	-96.6425
Latham	MO	38.5594	-92.6789
Latham	NY	42.7422	-73.7504
Lathrop	CA	37.8087	-121.3178
Lathrop	MO	39.5618	-94.3199
Lathrup	MI	42.4921	-83.2273
Latimer	IA	42.7629	-93.3655
Latimer	KS	38.7386	-96.846
Latimer	MS	30.4873	-88.8485
Laton	CA	36.4314	-119.6976
Latrobe	PA	40.3124	-79.3826
Latta	OK	34.7531	-96.7088
Latta	SC	34.3389	-79.4336
Lattimer	PA	40.9929	-75.9607
Lattimore	NC	35.3154	-81.6602
Lattingtown	NY	40.8946	-73.5953
Latty	OH	41.0879	-84.5832
Laud	IN	41.0483	-85.4501
Lauderdale	MN	44.9944	-93.2031
Lauderdale	MS	32.5104	-88.5264
Lauderdale Lakes	FL	26.1669	-80.2008
Lauderdale Lakes	WI	42.7723	-88.5806
Lauderdale-by-the-Sea	FL	26.1913	-80.0995
Lauderhill	FL	26.1622	-80.2244
Laughlin	NV	35.1404	-114.6166
Laughlin AFB	TX	29.3585	-100.7769
Launiupoko	HI	20.8544	-156.6425
Laupahoehoe	HI	19.9699	-155.2361
Laura	OH	39.9951	-84.4084
Laurel	DE	38.5715	-75.5711
Laurel	FL	27.1531	-82.4559
Laurel	IA	41.884	-92.9223
Laurel	IN	39.502	-85.1879
Laurel	MD	39.0951	-76.8612
Laurel	MS	31.6951	-89.145
Laurel	MT	45.674	-108.7768
Laurel	NE	42.4286	-97.0964
Laurel	NY	40.9729	-72.5545
Laurel	VA	37.6361	-77.5071
Laurel Bay	SC	32.4599	-80.7865
Laurel Heights	NJ	39.4569	-75.2235
Laurel Hill	FL	30.9606	-86.4578
Laurel Hill	NC	34.8095	-79.5455
Laurel Hill	VA	38.7059	-77.2433
Laurel Hollow	NY	40.8567	-73.4775
Laurel Lake	NJ	39.3263	-75.0306
Laurel Lake	PA	41.9527	-75.9226
Laurel Mountain	PA	40.2112	-79.185
Laurel Park	NC	35.3115	-82.5036
Laurel Park	VA	36.6885	-79.7866
Laurel Run	PA	41.2195	-75.8446
Laurel Springs	NJ	39.8205	-75.0054
Laureldale	PA	40.3897	-75.9135
Laureles	TX	26.1197	-97.4892
Laurelton	PA	40.879	-77.2043
Laurelville	OH	39.4739	-82.7364
Laurence Harbor	NJ	40.4468	-74.26
Laurens	IA	42.8475	-94.8479
Laurens	NY	42.5313	-75.0887
Laurens	SC	34.5027	-82.0214
Laurie	MO	38.208	-92.8254
Laurier	WA	48.9973	-118.2248
Laurinburg	NC	34.7621	-79.4774
Laurium	MI	47.2351	-88.4382
Laurys Station	PA	40.7235	-75.5431
Lava Hot Springs	ID	42.6201	-112.0099
Lavaca	AR	35.3302	-94.1829
Lavalette	WV	38.3224	-82.4479
Lavallette	NJ	39.9695	-74.0719
Lavelle	PA	40.7623	-76.3869
Laverne	OK	36.7053	-99.8967
Lavina	MT	46.295	-108.9388
Lavinia	TN	35.8508	-88.6527
Lavon	TX	33.0234	-96.437
Lavonia	GA	34.4339	-83.108
Lawai	HI	21.9201	-159.501
Lawler	IA	43.0719	-92.1528
Lawn	TX	32.1366	-99.7501
Lawndale	CA	33.8884	-118.3531
Lawndale	NC	35.4144	-81.5621
Lawnside	NJ	39.8673	-75.0289
Lawnton	PA	40.2653	-76.7984
Lawrence	IL	42.4433	-88.6417
Lawrence	IN	39.866	-85.9896
Lawrence	KS	38.96	-95.2629
Lawrence	MA	42.7003	-71.1614
Lawrence	MI	42.215	-86.0575
Lawrence	NE	40.2902	-98.2597
Lawrence	NY	40.6029	-73.7144
Lawrence	PA	40.3031	-80.1196
Lawrence Creek	OK	36.0838	-96.4268
Lawrence Park	PA	42.1506	-80.023
Lawrenceburg	IN	39.1074	-84.8758
Lawrenceburg	KY	38.0339	-84.9047
Lawrenceburg	TN	35.2497	-87.3325
Lawrenceport	IN	38.7471	-86.3901
Lawrenceville	GA	33.9529	-83.9922
Lawrenceville	IL	38.7263	-87.6873
Lawrenceville	NJ	40.3026	-74.7385
Lawrenceville	OH	39.9843	-83.8765
Lawrenceville	PA	41.9961	-77.1304
Lawrenceville	VA	36.7565	-77.8539
Lawson	AR	33.2	-92.4879
Lawson	MO	39.433	-94.2203
Lawson Heights	PA	40.2938	-79.3873
Lawtell	LA	30.5126	-92.1832
Lawtey	FL	30.0484	-82.0725
Lawton	IA	42.477	-96.1851
Lawton	MI	42.1673	-85.8465
Lawton	ND	48.3033	-98.3679
Lawton	OK	34.6192	-98.4211
Lawtonka Acres	OK	34.7805	-98.5296
Layhill	MD	39.0897	-77.04
Laymantown	VA	37.3639	-79.8601
Layton	FL	24.8251	-80.8116
Layton	NJ	41.2185	-74.8235
Layton	UT	41.0774	-111.9607
Laytonsville	MD	39.2087	-77.1353
Laytonville	CA	39.6623	-123.495
Lazear	CO	38.7788	-107.7804
Lazy Acres	CO	40.0856	-105.3344
Lazy Lake	FL	26.1563	-80.1452
Lazy Mountain	AK	61.6582	-148.9256
Lazy Y U	AZ	35.1369	-113.9685
Le Center	MN	44.3866	-93.7311
Le Claire	IA	41.5956	-90.377
Le Flore	OK	34.8946	-94.978
Le Grand	CA	37.2288	-120.254
Le Grand	IA	42.0072	-92.7751
Le Mars	IA	42.7815	-96.1733
Le Roy	IA	40.8779	-93.5926
Le Roy	IL	40.3394	-88.7611
Le Roy	MI	44.0381	-85.4538
Le Roy	MN	43.5133	-92.5078
Le Roy	NY	42.978	-77.9909
Le Sueur	MN	44.4705	-93.9018
LeChee	AZ	36.8609	-111.4244
LeRaysville	PA	41.8376	-76.1737
LeRoy	KS	38.086	-95.633
Leach	OK	36.1978	-94.9099
Leachville	AR	35.9115	-90.255
Lead	SD	44.3528	-103.7671
Lead Hill	AR	36.4136	-92.9072
Leadington	MO	37.8343	-90.4807
Leadore	ID	44.68	-113.3592
Leadville	CO	39.2473	-106.2935
Leadville North	CO	39.26	-106.3113
Leadwood	MO	37.8617	-90.5892
Leaf	MS	31.0275	-88.798
Leaf River	IL	42.1233	-89.404
League	TX	29.4901	-95.1091
Leakesville	MS	31.1492	-88.5559
Leakey	TX	29.7254	-99.7631
Leal	ND	47.1049	-98.3155
Lealman	FL	27.8197	-82.6846
Leamersville	PA	40.3743	-78.4313
Leamington	UT	39.5313	-112.2852
Leander	TX	30.5743	-97.8617
Leando	IA	40.8212	-92.0745
Learned	MS	32.1971	-90.548
Leary	GA	31.4844	-84.5117
Leary	TX	33.467	-94.2113
Leasburg	MO	38.0948	-91.2953
Leavenworth	IN	38.2001	-86.3501
Leavenworth	KS	39.3227	-94.925
Leavenworth	WA	47.5947	-120.6639
Leavittsburg	OH	41.2469	-80.8775
Leawood	KS	38.9073	-94.6252
Leawood	MO	37.0311	-94.5019
Lebam	WA	46.5641	-123.5509
Lebanon	IL	38.6007	-89.8097
Lebanon	IN	40.0331	-86.4482
Lebanon	KS	39.8102	-98.5573
Lebanon	KY	37.5702	-85.2601
Lebanon	MO	37.6721	-92.6597
Lebanon	NE	40.0488	-100.2759
Lebanon	NH	43.6354	-72.2538
Lebanon	NJ	40.6419	-74.8333
Lebanon	OH	39.4256	-84.2132
Lebanon	OK	33.9717	-96.9238
Lebanon	OR	44.531	-122.9081
Lebanon	PA	40.3412	-76.4227
Lebanon	SD	45.0688	-99.7664
Lebanon	TN	36.1994	-86.3446
Lebanon	VA	36.8995	-82.0785
Lebanon	WI	43.2574	-88.6322
Lebanon Church	VA	39.0559	-78.3705
Lebanon Junction	KY	37.8352	-85.7224
Lebanon South	PA	40.3281	-76.4068
Lebeau	LA	30.7328	-91.9694
Lebec	CA	34.8446	-118.8992
Lebo	KS	38.4162	-95.8625
Lecanto	FL	28.8251	-82.4998
Lecompte	LA	31.0882	-92.3999
Lecompton	KS	39.0259	-95.395
Ledbetter	KY	37.0524	-88.4968
Ledgewood	NJ	40.8833	-74.668
Ledyard	IA	43.4192	-94.1593
Lee	FL	30.4131	-83.3041
Lee	IL	41.7954	-88.9417
Lee	MA	42.3068	-73.2507
Lee Acres	NM	36.7048	-108.0615
Lee Center	IL	41.7503	-89.2762
Lee Mont	VA	37.7799	-75.6802
Lee Vining	CA	37.9549	-119.122
Lee's Summit	MO	38.9216	-94.3848
Leechburg	PA	40.6304	-79.6022
Leedey	OK	35.8684	-99.3449
Leeds	AL	33.5468	-86.5714
Leeds	ND	48.2872	-99.4343
Leeds	NY	42.2554	-73.8935
Leeds	UT	37.2372	-113.3471
Leeds Point	NJ	39.4906	-74.4433
Leeper	PA	41.3705	-79.3056
Leesburg	AL	34.1786	-85.7779
Leesburg	FL	28.7172	-81.9031
Leesburg	GA	31.7321	-84.1685
Leesburg	IN	41.3307	-85.849
Leesburg	NJ	39.2626	-74.9819
Leesburg	OH	39.3418	-83.5519
Leesburg	VA	39.1064	-77.5592
Leesport	PA	40.4444	-75.9672
Leesville	LA	31.1411	-93.2842
Leesville	OH	40.4521	-81.2096
Leesylvania	VA	38.6083	-77.2829
Leeton	MO	38.5833	-93.6953
Leetonia	OH	40.8788	-80.7629
Leetsdale	PA	40.5639	-80.216
Lefors	TX	35.4396	-100.8039
Legend Lake	WI	44.8951	-88.5431
Leggett	CA	39.8635	-123.7252
Leggett	NC	35.9895	-77.5801
Lehi	UT	40.4171	-111.8711
Lehigh	IA	42.3582	-94.0534
Lehigh	KS	38.3744	-97.3024
Lehigh	OK	34.4747	-96.2217
Lehigh Acres	FL	26.6127	-81.6388
Lehighton	PA	40.8277	-75.7165
Lehr	ND	46.2824	-99.3529
Leicester	NY	42.7709	-77.8969
Leigh	NE	41.7033	-97.2407
Leighton	AL	34.6937	-87.5243
Leighton	IA	41.3388	-92.7863
Leilani Estates	HI	19.4658	-154.9157
Leipsic	DE	39.2405	-75.5155
Leipsic	OH	41.1131	-83.9676
Leisure	FL	25.4939	-80.4361
Leisure	NJ	40.0438	-74.1864
Leisure Knoll	NJ	40.0181	-74.2896
Leisure Lake	MO	40.1098	-93.7235
Leisure Village East	NJ	40.0404	-74.1689
Leisure Village West	NJ	40.0103	-74.2809
Leisure World	MD	39.1041	-77.0689
Leisuretowne	NJ	39.8945	-74.7095
Leitchfield	KY	37.4862	-86.2847
Leiters Ford	IN	41.1176	-86.3799
Leitersburg	MD	39.6928	-77.6206
Leith	ND	46.3649	-101.6414
Leith-Hatfield	PA	39.8772	-79.7313
Leland	IA	43.334	-93.6318
Leland	IL	41.616	-88.7983
Leland	MI	45.0214	-85.7571
Leland	MS	33.4048	-90.8909
Leland	NC	34.223	-78.0447
Leland Grove	IL	39.7787	-89.6839
Lelia Lake	TX	34.902	-100.7662
Lely	FL	26.1055	-81.7278
Lely Resort	FL	26.0964	-81.7045
Lemannville	LA	30.101	-90.9284
Lemay	MO	38.5335	-90.285
Leming	TX	29.0683	-98.4722
Lemitar	NM	34.155	-106.9122
Lemmon	SD	45.9383	-102.1598
Lemmon Valley	NV	39.6874	-119.8332
Lemon Cove	CA	36.3809	-119.0285
Lemon Grove	CA	32.7331	-117.0344
Lemon Grove	FL	27.5931	-81.6503
Lemon Hill	CA	38.5172	-121.4573
Lemont	IL	41.6672	-87.982
Lemont	PA	40.8119	-77.8162
Lemont Furnace	PA	39.9111	-79.663
Lemoore	CA	36.2944	-119.7983
Lemoore Station	CA	36.2633	-119.9048
Lemoyne	NE	41.2766	-101.8134
Lemoyne	PA	40.2442	-76.8991
Lena	IL	42.3786	-89.8217
Lena	MS	32.594	-89.5948
Lena	WI	44.953	-88.0473
Lenapah	OK	36.8513	-95.6357
Lenape Heights	PA	40.7634	-79.5216
Lenexa	KS	38.9653	-94.8039
Lengby	MN	47.5153	-95.6346
Lenhartsville	PA	40.5713	-75.8897
Lenkerville	PA	40.5327	-76.9594
Lennon	MI	42.9854	-83.9325
Lennox	CA	33.9381	-118.3585
Lennox	SD	43.3495	-96.8937
Lenoir	NC	35.9077	-81.5248
Lenoir	TN	35.8158	-84.283
Lenora	KS	39.6109	-100.0014
Lenox	GA	31.261	-83.4669
Lenox	IA	40.8832	-94.5579
Lenox	MA	42.3612	-73.2868
Lenox	TN	36.0876	-89.4973
Lenox Dale	MA	42.3337	-73.2492
Lenwood	CA	34.8861	-117.1078
Lenzburg	IL	38.2863	-89.8178
Leo-Cedarville	IN	41.2206	-85.0219
Leola	AR	34.1701	-92.5914
Leola	PA	40.093	-76.189
Leola	SD	45.7211	-98.9385
Leoma	TN	35.1581	-87.3465
Leominster	MA	42.5209	-71.7706
Leon	IA	40.7413	-93.7556
Leon	KS	37.6897	-96.7838
Leon	OK	33.8773	-97.4291
Leon	WV	38.7481	-81.9545
Leon Valley	TX	29.4954	-98.6143
Leona	KS	39.786	-95.3214
Leona	TX	31.1537	-95.976
Leona Valley	CA	34.6081	-118.3013
Leonard	MI	42.8652	-83.1429
Leonard	MN	47.6498	-95.2642
Leonard	MO	39.8944	-92.182
Leonard	ND	46.6523	-97.2499
Leonard	OK	35.9228	-95.801
Leonard	TX	33.3832	-96.2465
Leonardo	NJ	40.4197	-74.0602
Leonardtown	MD	38.3039	-76.6397
Leonardville	KS	39.364	-96.8596
Leonia	NJ	40.8634	-73.9885
Leonidas	MN	47.4677	-92.5674
Leonore	IL	41.1889	-88.9823
Leonville	LA	30.4619	-91.9835
Leopold	IN	38.1037	-86.5828
Leopolis	WI	44.7655	-88.8447
Leota	MN	43.8264	-96.0242
Leoti	KS	38.4834	-101.3576
Lepanto	AR	35.6085	-90.333
Lequire	OK	35.1111	-95.1119
Lerna	IL	39.4179	-88.2888
Leroy	AL	31.495	-87.9728
Leroy	IN	41.3591	-87.2712
Leroy	TX	31.7324	-97.0217
Lesage	WV	38.4867	-82.2823
Leshara	NE	41.3298	-96.4292
Leslie	AR	35.8295	-92.556
Leslie	GA	31.9548	-84.0871
Leslie	MI	42.4503	-84.4326
Leslie	MO	38.4179	-91.231
Lesslie	SC	34.8838	-80.9486
Lester	AL	34.9828	-87.1555
Lester	IA	43.4403	-96.3314
Lester	WV	37.732	-81.3027
Lester Prairie	MN	44.8833	-94.037
Lesterville	SD	43.0386	-97.5906
Letcher	SD	43.9003	-98.1464
Letha	ID	43.8928	-116.647
Letona	AR	35.3635	-91.8295
Letts	IA	41.33	-91.2354
Letts	IN	39.234	-85.5685
Leupp	AZ	35.2966	-111.0036
Levan	UT	39.5562	-111.8606
Levant	KS	39.3881	-101.1948
Levasy	MO	39.1352	-94.1281
Level Green	PA	40.3902	-79.7215
Level Park-Oak Park	MI	42.3713	-85.2688
Level Plains	AL	31.3071	-85.7687
Levelland	TX	33.5815	-102.3641
Levelock	AK	59.0682	-156.901
Levering	MI	45.6348	-84.784
Levittown	NY	40.724	-73.5127
Levittown	PA	40.1523	-74.8523
Lewellen	NE	41.3305	-102.1437
Lewes	DE	38.7786	-75.1437
Lewis	CO	37.5017	-108.6601
Lewis	IA	41.3064	-95.0843
Lewis	IN	39.2601	-87.2553
Lewis	KS	37.937	-99.2547
Lewis	WI	45.7219	-92.3922
Lewis Run	PA	41.8676	-78.654
Lewis and Clark	MO	39.5359	-95.0515
Lewisberry	PA	40.1356	-76.8609
Lewisburg	KY	36.9872	-86.9502
Lewisburg	LA	30.3676	-90.102
Lewisburg	OH	39.8506	-84.5435
Lewisburg	PA	40.9641	-76.89
Lewisburg	TN	35.4516	-86.7907
Lewisburg	WV	37.8094	-80.4326
Lewisport	KY	37.9307	-86.9028
Lewiston	CA	40.6969	-122.8225
Lewiston	ID	46.3931	-116.9935
Lewiston	ME	44.0895	-70.1721
Lewiston	MI	44.8776	-84.3036
Lewiston	MN	43.9824	-91.8695
Lewiston	NE	40.2431	-96.4066
Lewiston	NY	43.1719	-79.0407
Lewiston	UT	41.9685	-111.8858
Lewiston Woodville	NC	36.1149	-77.1796
Lewistown	IL	40.3969	-90.1555
Lewistown	MD	39.5402	-77.4206
Lewistown	MO	40.0848	-91.8134
Lewistown	MT	47.0514	-109.4524
Lewistown	OH	40.4238	-83.8846
Lewistown	PA	40.5972	-77.5715
Lewistown Heights	MT	47.0784	-109.4735
Lewisville	AR	33.3601	-93.584
Lewisville	ID	43.6957	-112.0139
Lewisville	IN	39.8066	-85.3531
Lewisville	MN	43.9241	-94.4341
Lewisville	NC	36.1052	-80.4246
Lewisville	OH	39.7671	-81.2182
Lewisville	TX	33.0507	-96.9746
Lewisville	WA	45.8165	-122.5082
Lexa	AR	34.5982	-90.7519
Lexington	AL	34.9594	-87.3728
Lexington	GA	33.8701	-83.1102
Lexington	IL	40.647	-88.7841
Lexington	MA	42.4452	-71.23
Lexington	MI	43.2672	-82.537
Lexington	MN	45.1382	-93.1714
Lexington	MO	39.1803	-93.8691
Lexington	MS	33.1171	-90.0496
Lexington	NC	35.7972	-80.2743
Lexington	NE	40.7773	-99.7466
Lexington	OH	40.6796	-82.5782
Lexington	OK	35.0176	-97.335
Lexington	OR	45.4462	-119.688
Lexington	SC	33.9929	-81.2218
Lexington	TN	35.6421	-88.3753
Lexington	TX	30.4143	-97.0099
Lexington	VA	37.7823	-79.4443
Lexington	WA	46.1894	-122.9126
Lexington Hills	CA	37.159	-121.9888
Lexington Park	MD	38.2494	-76.4436
Lexington-Fayette	KY	38.0407	-84.4583
Leyner	CO	40.0511	-105.1074
Libby	MT	48.3864	-115.5567
Liberal	KS	37.0461	-100.9277
Liberal	MO	37.559	-94.5172
Liberty	IL	39.8797	-91.1066
Liberty	IN	39.6349	-84.9273
Liberty	KS	37.1564	-95.5977
Liberty	KY	37.318	-84.9305
Liberty	MO	39.2413	-94.4194
Liberty	MS	31.1619	-90.7983
Liberty	NC	35.855	-79.5693
Liberty	NE	40.0855	-96.483
Liberty	NY	41.7966	-74.7432
Liberty	OK	35.853	-95.9862
Liberty	PA	40.3217	-79.8632
Liberty	SC	34.791	-82.7014
Liberty	TN	36.0045	-85.9778
Liberty	TX	30.0388	-94.7888
Liberty	UT	41.3425	-111.8649
Liberty Center	IN	40.7037	-85.2738
Liberty Center	OH	41.4436	-84.0078
Liberty Corner	NJ	40.6625	-74.5846
Liberty Hill	TX	30.6634	-97.9055
Liberty Lake	WA	47.6685	-117.1042
Liberty Mills	IN	41.0421	-85.7383
Liberty Triangle	FL	29.076	-82.2191
Libertytown	MD	39.4891	-77.2569
Libertyville	AL	31.2401	-86.457
Libertyville	IA	40.9582	-92.0496
Libertyville	IL	42.2847	-87.9665
Libertyville	IN	39.605	-87.5182
Liborio Negrón Torres	PR	18.0431	-66.9428
Licking	MO	37.5005	-91.8611
Lidderdale	IA	42.1224	-94.7836
Lidgerwood	ND	46.0737	-97.1452
Lido Beach	NY	40.5891	-73.6043
Liebenthal	KS	38.6545	-99.32
Light Oak	NC	35.2867	-81.4774
Lighthouse Point	FL	26.2778	-80.0886
Lightstreet	PA	41.0398	-76.4187
Lignite	ND	48.8772	-102.5644
Ligonier	IN	41.4619	-85.5959
Ligonier	PA	40.2449	-79.2375
Lihue	HI	21.9726	-159.3558
Likely	CA	41.2268	-120.5012
Lilbourn	MO	36.5908	-89.6131
Lilburn	GA	33.8906	-84.1369
Lilesville	NC	34.9675	-79.9845
Lillian	AL	30.4189	-87.4208
Lillie	LA	32.92	-92.6613
Lillington	NC	35.4131	-78.8117
Lilly	GA	32.1465	-83.8775
Lilly	PA	40.4242	-78.6202
Lily Lake	IL	41.9573	-88.472
Lily Lake	WI	42.5657	-88.21
Lilydale	MN	44.9088	-93.1308
Lima	IL	40.177	-91.3783
Lima	MT	44.6383	-112.5918
Lima	NY	42.9069	-77.6123
Lima	OH	40.7407	-84.1121
Lima	OK	35.1737	-96.5981
Lima	PA	39.9194	-75.4415
Limaville	OH	40.9855	-81.1507
Lime	AK	61.3304	-155.2381
Lime Lake	NY	42.433	-78.4847
Lime Ridge	PA	41.0261	-76.3501
Lime Ridge	WI	43.4676	-90.1577
Lime Springs	IA	43.4499	-92.2841
Limestone	FL	27.3672	-81.9048
Limestone	IL	41.1487	-87.9559
Limestone	ME	46.9112	-67.8308
Limestone	NY	42.0173	-78.6313
Limestone	OK	36.3143	-95.7477
Limestone Creek	FL	26.9433	-80.1408
Limon	CO	39.2651	-103.6859
Lincoln	AL	33.5802	-86.1279
Lincoln	AR	35.9488	-94.4175
Lincoln	CA	38.8745	-121.2929
Lincoln	DE	38.8678	-75.4225
Lincoln	IA	42.2627	-92.6923
Lincoln	ID	43.5182	-111.9692
Lincoln	IL	40.1507	-89.3703
Lincoln	IN	40.6164	-86.2103
Lincoln	ME	45.3627	-68.5017
Lincoln	MI	44.6844	-83.4126
Lincoln	MO	38.3941	-93.3307
Lincoln	MT	46.9534	-112.6715
Lincoln	ND	46.7689	-100.6977
Lincoln	NE	40.8089	-96.6779
Lincoln	NH	44.0605	-71.671
Lincoln	OH	39.953	-83.132
Lincoln	OR	44.9779	-124.0061
Lincoln	PA	40.2914	-79.8599
Lincoln	VT	44.1027	-72.9938
Lincoln Beach	OR	44.8732	-124.0314
Lincoln Center	KS	39.043	-98.1467
Lincoln Heights	OH	39.2435	-84.457
Lincoln Park	CO	38.4252	-105.2131
Lincoln Park	GA	32.8674	-84.3356
Lincoln Park	MI	42.2433	-83.1813
Lincoln Park	NJ	40.9238	-74.3042
Lincoln Park	NY	41.958	-74.0048
Lincoln Park	PA	40.3147	-75.9886
Lincoln University	PA	39.8065	-75.9279
Lincolndale	NY	41.3353	-73.7267
Lincolnia	VA	38.8158	-77.1543
Lincolnshire	IL	42.1965	-87.9177
Lincolnshire	KY	38.2238	-85.6216
Lincolnton	GA	33.7927	-82.4784
Lincolnton	NC	35.4757	-81.2392
Lincolnville	KS	38.4943	-96.9615
Lincolnville	PA	41.7903	-79.8393
Lincolnville	SC	33.0079	-80.1555
Lincolnwood	IL	42.0054	-87.733
Lincroft	NJ	40.3354	-74.1327
Lind	WA	46.9703	-118.6164
Linda	CA	39.1241	-121.5422
Lindale	GA	34.1877	-85.1807
Lindale	TX	32.4941	-95.4073
Lindcove	CA	36.358	-119.0646
Linden	AL	32.3014	-87.7926
Linden	AZ	34.2696	-110.1364
Linden	CA	38.0181	-121.1016
Linden	IA	41.6427	-94.27
Linden	IN	40.189	-86.9023
Linden	MI	42.8192	-83.7812
Linden	NC	35.2546	-78.7476
Linden	NJ	40.6273	-74.2363
Linden	TN	35.6123	-87.843
Linden	TX	33.011	-94.3626
Linden	WI	42.9186	-90.2742
Lindenhurst	IL	42.4171	-88.0264
Lindenhurst	NY	40.6858	-73.3716
Lindenwold	NJ	39.8188	-74.99
Lindisfarne	MT	47.8042	-114.2082
Lindon	UT	40.342	-111.7173
Lindrith	NM	36.3155	-107.0392
Linds Crossing	PA	40.4401	-78.3233
Lindsay	CA	36.2091	-119.0933
Lindsay	MT	47.2249	-105.1528
Lindsay	NE	41.6993	-97.6941
Lindsay	OK	34.8405	-97.6099
Lindsay	TX	33.6423	-97.2197
Lindsborg	KS	38.5771	-97.674
Lindsey	OH	41.4217	-83.221
Lindstrom	MN	45.3858	-92.8437
Lindy	NE	42.7351	-97.75
Linesville	PA	41.6564	-80.4224
Lineville	AL	33.3128	-85.7523
Lineville	IA	40.587	-93.5232
Linganore	MD	39.4137	-77.3012
Lingle	WY	42.1387	-104.346
Linglestown	PA	40.3443	-76.7948
Lingleville	TX	32.2432	-98.3767
Linn	KS	39.6793	-97.0868
Linn	MO	38.4788	-91.845
Linn	TX	26.5633	-98.1289
Linn Creek	MO	38.0429	-92.714
Linn Grove	IA	42.8939	-95.2436
Linn Grove	IN	40.645	-85.0347
Linn Valley	KS	38.3754	-94.7109
Linndale	OH	41.4451	-81.7664
Linnell Camp	CA	36.3089	-119.2226
Linneus	MO	39.8775	-93.1866
Linnsburg	IN	40.0005	-86.7984
Linntown	PA	40.9563	-76.9005
Lino Lakes	MN	45.1555	-93.1069
Linoma Beach	NE	41.0573	-96.3141
Linthicum	MD	39.2096	-76.6647
Linton	IN	39.0355	-87.1571
Linton	ND	46.2687	-100.2329
Linton Hall	VA	38.7526	-77.576
Linville	NC	36.0675	-81.8714
Linville	VA	38.5166	-78.8351
Linwood	KS	39.002	-95.0371
Linwood	NE	41.4123	-96.9323
Linwood	NJ	39.3437	-74.571
Linwood	NY	42.8967	-77.9476
Linwood	PA	39.8254	-75.4252
Lionville	PA	40.0537	-75.6448
Lipan	TX	32.5187	-98.0471
Lipscomb	AL	33.426	-86.9261
Lipscomb	TX	36.2215	-100.2621
Lisbon	FL	28.8825	-81.7743
Lisbon	IA	41.9205	-91.3916
Lisbon	IL	41.4806	-88.4559
Lisbon	LA	32.7894	-92.8672
Lisbon	MD	39.3366	-77.0705
Lisbon	ME	44.0297	-70.1075
Lisbon	ND	46.439	-97.6844
Lisbon	NH	44.2118	-71.9096
Lisbon	OH	40.7751	-80.7628
Lisbon Falls	ME	44.0086	-70.0576
Lisco	NE	41.4987	-102.6236
Liscomb	IA	42.1913	-93.0063
Lisle	IL	41.7921	-88.0877
Lisle	NY	42.3491	-76.0055
Lisman	AL	32.1717	-88.2841
Lismore	MN	43.7491	-95.9481
Litchfield	CA	40.3877	-120.3807
Litchfield	CT	41.7457	-73.1892
Litchfield	IL	39.176	-89.6655
Litchfield	MI	42.0402	-84.7522
Litchfield	MN	45.122	-94.5259
Litchfield	NE	41.156	-99.1531
Litchfield Beach	SC	33.4744	-79.1146
Litchfield Park	AZ	33.5018	-112.3595
Litchville	ND	46.6566	-98.1917
Literberry	IL	39.8516	-90.1979
Lithia Springs	GA	33.7825	-84.6485
Lithium	MO	37.8318	-89.8833
Lithonia	GA	33.713	-84.1062
Lithopolis	OH	39.8146	-82.8174
Lititz	PA	40.154	-76.3043
Little	OK	34.084	-96.616
Little America	WY	41.5494	-109.8849
Little Bitterroot Lake	MT	48.1339	-114.7259
Little Britain	PA	39.779	-76.1087
Little Browning	MT	48.6256	-112.3513
Little Canada	MN	45.0233	-93.0837
Little Cedar	IA	43.38	-92.7257
Little Chute	WI	44.2911	-88.3204
Little Creek	DE	39.1659	-75.4481
Little Cypress	TX	30.1781	-93.7553
Little Eagle	SD	45.6851	-100.7948
Little Elm	TX	33.1925	-96.92
Little Falls	ME	43.7354	-70.4354
Little Falls	MN	45.9856	-94.3597
Little Falls	NY	43.0448	-74.8567
Little Ferry	NJ	40.8434	-74.0342
Little Flock	AR	36.3833	-94.1373
Little Grass Valley	CA	39.7252	-120.9591
Little Hocking	OH	39.2585	-81.703
Little Meadows	PA	41.989	-76.1277
Little Mountain	SC	34.1969	-81.4124
Little Orleans	MD	39.6305	-78.3958
Little Ponderosa	OK	36.9612	-100.8781
Little River	CA	39.2703	-123.7817
Little River	KS	38.3982	-98.0149
Little River	SC	33.8806	-78.6405
Little River-Academy	TX	30.9788	-97.347
Little Rock	AR	34.7254	-92.3586
Little Rock	IA	43.4471	-95.8804
Little Rock	MN	47.8646	-95.1002
Little Rock	OK	36.215	-95.0912
Little Rock	SC	34.4691	-79.3899
Little Round Lake	WI	45.9694	-91.3689
Little Silver	NJ	40.337	-74.0345
Little Sioux	IA	41.8082	-96.0274
Little Sturgeon	WI	44.842	-87.5745
Little Valley	CA	40.893	-121.178
Little Valley	NY	42.2494	-78.7988
Little Walnut	NM	32.8256	-108.2867
Little York	IL	41.0109	-90.7472
Little York	IN	38.6993	-85.9046
Littlefield	AZ	36.8659	-113.936
Littlefield	TX	33.9192	-102.3348
Littlefork	MN	48.3964	-93.5578
Littlejohn Island	ME	43.7607	-70.1266
Littlerock	CA	34.5251	-117.9816
Littlestown	PA	39.7455	-77.0857
Littleton	CO	39.5904	-105.0201
Littleton	IL	40.234	-90.6223
Littleton	NC	36.4343	-77.911
Littleton	NH	44.3308	-71.7687
Littleton	WV	39.7045	-80.5159
Littleton Common	MA	42.5345	-71.4721
Littleville	AL	34.5951	-87.6707
Live Oak	CA	36.986	-121.9804
Live Oak	FL	30.2956	-82.9851
Live Oak	SC	34.056	-78.9397
Live Oak	TX	29.5554	-98.34
Livengood	AK	65.4765	-148.4228
Livermore	CA	37.687	-121.7598
Livermore	IA	42.8678	-94.1838
Livermore	KY	37.492	-87.1341
Livermore Falls	ME	44.4726	-70.1808
Liverpool	IL	40.3899	-90.0016
Liverpool	NY	43.1056	-76.2097
Liverpool	PA	40.5735	-76.9926
Liverpool	TX	29.3018	-95.2745
Livingston	AL	32.5955	-88.1869
Livingston	CA	37.3873	-120.7249
Livingston	IL	38.9686	-89.7637
Livingston	KY	37.2972	-84.2151
Livingston	LA	30.4953	-90.7467
Livingston	MT	45.6655	-110.5559
Livingston	SC	33.5531	-81.1195
Livingston	TN	36.3866	-85.3261
Livingston	TX	30.71	-94.9379
Livingston	WI	42.9001	-90.4337
Livingston Manor	NY	41.8872	-74.8236
Livingston Wheeler	NM	32.3917	-104.2028
Livonia	IN	38.5506	-86.2763
Livonia	LA	30.5622	-91.5501
Livonia	MI	42.3972	-83.3723
Livonia	MO	40.492	-92.7005
Livonia	NY	42.8219	-77.6688
Livonia Center	NY	42.8211	-77.642
Lizton	IN	39.8836	-86.5422
Llano	TX	30.751	-98.6765
Llano Grande	TX	26.1309	-97.9684
Llano del Medio	NM	35.1881	-105.1163
Llewellyn	PA	40.6724	-76.2776
Llewellyn Park	NJ	40.7893	-74.2397
Lloyd	FL	30.4834	-84.0261
Lloyd Harbor	NY	40.9215	-73.4434
Lloydsville	OH	40.0678	-80.9977
Lluveras	PR	18.038	-66.9038
Loa	UT	38.4038	-111.6451
Loachapoka	AL	32.6079	-85.5985
Loami	IL	39.6741	-89.8479
Lobeco	SC	32.5512	-80.7354
Lobelville	TN	35.7517	-87.7975
Lobo Canyon	NM	35.2238	-107.721
Loch Arbour	NJ	40.2323	-74.0
Loch Lloyd	MO	38.8282	-94.5973
Loch Lomond	VA	38.7807	-77.482
Loch Lynn Heights	MD	39.3918	-79.3727
Loch Sheldrake	NY	41.7752	-74.6596
Lochbuie	CO	40.0091	-104.7265
Lochearn	MD	39.3479	-76.7272
Lochmoor Waterway Estates	FL	26.6425	-81.9072
Lochsloy	WA	48.0597	-122.0411
Lock Haven	PA	41.1371	-77.4532
Lock Springs	MO	39.8488	-93.7762
Lockbourne	OH	39.8089	-82.9873
Lockeford	CA	38.1491	-121.1543
Lockesburg	AR	33.9729	-94.1796
Lockett	TX	34.0826	-99.3738
Lockhart	AL	31.013	-86.3503
Lockhart	FL	28.6271	-81.4338
Lockhart	SC	34.796	-81.467
Lockhart	TX	29.8788	-97.6833
Lockington	OH	40.2076	-84.2373
Lockland	OH	39.2279	-84.4565
Lockney	TX	34.1231	-101.4425
Lockport	IL	41.591	-88.0297
Lockport	LA	29.6441	-90.5316
Lockport	NY	43.1695	-78.6958
Lockport Heights	IL	41.6215	-88.0224
Lockport Heights	LA	29.659	-90.5506
Lockridge	IA	40.9936	-91.7507
Lockwood	CA	35.9401	-121.0783
Lockwood	MO	37.387	-93.9599
Lockwood	MT	45.8305	-108.3971
Loco	OK	34.3295	-97.6806
Loco Hills	NM	32.8197	-103.9784
Locust	NC	35.2686	-80.4367
Locust Fork	AL	33.8768	-86.6471
Locust Gap	PA	40.77	-76.4406
Locust Grove	GA	33.3483	-84.1025
Locust Grove	OK	36.1982	-95.1689
Locust Grove	VA	38.9695	-78.4021
Locust Mount	VA	37.6124	-75.7017
Locust Valley	NY	40.8781	-73.5893
Locustdale	PA	40.7785	-76.3736
Loda	IL	40.5149	-88.0762
Lodge	SC	33.0678	-80.9537
Lodge Grass	MT	45.3143	-107.3678
Lodge Pole	MT	48.0272	-108.5517
Lodgepole	NE	41.1489	-102.6386
Lodi	CA	38.1216	-121.2908
Lodi	NJ	40.8779	-74.0825
Lodi	NY	42.6134	-76.822
Lodi	OH	41.0388	-82.0099
Lodi	WI	43.3155	-89.5399
Lodoga	CA	39.3043	-122.5059
Lofall	WA	47.8105	-122.652
Log Cabin	TX	32.2235	-96.0224
Log Lane	CO	40.2697	-103.829
Logan	IA	41.6454	-95.7913
Logan	KS	39.6617	-99.5673
Logan	MT	45.8829	-111.4238
Logan	ND	48.1596	-101.1756
Logan	NM	35.3555	-103.453
Logan	OH	39.5384	-82.4064
Logan	UT	41.7403	-111.8418
Logan	WV	37.8519	-81.9881
Logan Creek	NV	39.0651	-119.9245
Logan Elm	OH	39.5702	-82.9467
Logansport	IN	40.7481	-86.3547
Logansport	LA	31.9758	-93.9934
Loganton	PA	41.0342	-77.3023
Loganville	GA	33.8365	-83.8961
Loganville	PA	39.8559	-76.7079
Loganville	WI	43.437	-90.0374
Loghill	CO	38.1994	-107.7753
Lohman	MO	38.5429	-92.3646
Lohrville	IA	42.2669	-94.5515
Lohrville	WI	44.0382	-89.1212
Loleta	CA	40.6409	-124.2226
Lolita	TX	28.8325	-96.5388
Lolo	MT	46.7719	-114.1085
Loma	CO	39.2075	-108.805
Loma	MT	47.9511	-110.4886
Loma	ND	48.6377	-98.5257
Loma Grande	TX	28.7221	-99.8327
Loma Linda	CA	34.0429	-117.2489
Loma Linda	MO	36.9879	-94.5902
Loma Linda	TX	28.007	-97.4994
Loma Linda East	TX	27.7663	-98.1942
Loma Linda West	TX	26.4205	-98.9304
Loma Mar	CA	37.2658	-122.3007
Loma Rica	CA	39.3203	-121.4038
Loma Vista	TX	26.4169	-98.9814
Lomas	PR	18.2688	-65.9096
Lomas Verdes	PR	18.3823	-67.1201
Lomax	IL	40.6792	-91.0754
Lombard	IL	41.8738	-88.0155
Lometa	TX	31.2166	-98.3924
Lomira	WI	43.5942	-88.4432
Lomita	CA	33.7933	-118.3175
Lompico	CA	37.1146	-122.0528
Lompoc	CA	34.6627	-120.4708
Lonaconing	MD	39.5656	-78.9788
London	AR	35.3276	-93.2435
London	CA	36.4805	-119.4449
London	IN	39.6274	-85.9167
London	KY	37.11	-84.0817
London	OH	39.8928	-83.4389
London Mills	IL	40.7106	-90.2662
Londonderry	NH	42.8534	-71.3624
Londonderry	VT	43.2301	-72.808
Lone Chimney	OK	36.2326	-96.7929
Lone Elm	KS	38.0796	-95.2431
Lone Grove	OK	34.181	-97.2533
Lone Jack	MO	38.8709	-94.1856
Lone Oak	GA	33.1724	-84.8173
Lone Oak	TN	35.2008	-85.3685
Lone Oak	TX	32.9961	-95.9407
Lone Pine	CA	36.5744	-118.0806
Lone Rock	IA	43.2209	-94.3253
Lone Rock	WI	43.1857	-90.2013
Lone Star	TX	32.94	-94.7091
Lone Tree	CO	39.5309	-104.871
Lone Tree	IA	41.4859	-91.4267
Lone Wolf	OK	34.9904	-99.2456
Lonepine	MT	47.6921	-114.6396
Lonerock	OR	45.0887	-119.8841
Lonetree	WY	41.0344	-110.144
Long	OK	35.4978	-94.5389
Long Barn	CA	38.0933	-120.1347
Long Beach	CA	33.7808	-118.1682
Long Beach	IN	41.7431	-86.8485
Long Beach	MD	38.4588	-76.4736
Long Beach	MN	45.6521	-95.4308
Long Beach	MS	30.3545	-89.1627
Long Beach	NY	40.5858	-73.6654
Long Beach	WA	46.3619	-124.0578
Long Branch	NJ	40.2954	-73.9899
Long Branch	PA	40.0983	-79.8801
Long Branch	VA	38.8305	-77.27
Long Creek	IL	39.8052	-88.8473
Long Creek	NC	34.434	-78.0172
Long Creek	ND	48.101	-103.2546
Long Creek	OR	44.7142	-119.1042
Long Grove	IA	41.6922	-90.5803
Long Grove	IL	42.195	-88.011
Long Hill	CT	41.2666	-73.2284
Long Hollow	SD	45.6835	-97.1586
Long Island	KS	39.9461	-99.5339
Long Lake	IL	42.3721	-88.1273
Long Lake	MN	44.9832	-93.5701
Long Lake	NY	43.9675	-74.4269
Long Lake	SD	45.8567	-99.2058
Long Lake	WI	45.843	-88.6673
Long Lake Colony	SD	45.6026	-98.826
Long Neck	DE	38.622	-75.1621
Long Pine	NE	42.5353	-99.7027
Long Point	IL	41.0053	-88.893
Long Prairie	MN	45.9747	-94.8614
Long Valley	NJ	40.7816	-74.7768
Long View	NC	35.7231	-81.3855
Longboat Key	FL	27.4005	-82.6442
Longbranch	WA	47.2236	-122.7669
Longcreek	SC	34.7842	-83.2564
Longdale	OK	36.1338	-98.5512
Longfellow	PA	40.5066	-77.6656
Longford	KS	39.1721	-97.3291
Longmeadow	MA	42.0481	-72.5693
Longmont	CO	40.1699	-105.1018
Longoria	TX	26.3024	-98.6425
Longport	NJ	39.3113	-74.527
Longstreet	LA	32.098	-93.9499
Longton	KS	37.3775	-96.0818
Longtown	MO	37.6703	-89.7741
Longtown	OK	35.2424	-95.5186
Longview	IL	39.8859	-88.0662
Longview	MS	33.4011	-88.934
Longview	TX	32.5193	-94.7646
Longview	WA	46.1457	-122.9643
Longview Heights	WA	46.1798	-122.9536
Longville	LA	30.6106	-93.225
Longville	MN	46.9874	-94.212
Longwood	FL	28.7014	-81.3484
Lonoke	AR	34.7905	-91.9074
Lonsdale	AR	34.545	-92.8106
Lonsdale	MN	44.4776	-93.4242
Loogootee	IN	38.6757	-86.9141
Lookeba	OK	35.363	-98.3641
Lookingglass	OR	43.1848	-123.4999
Lookout	CA	41.2104	-121.153
Lookout Mountain	AL	34.1159	-85.9655
Lookout Mountain	GA	34.9665	-85.3619
Lookout Mountain	TN	34.9945	-85.3516
Loomis	CA	38.8094	-121.1955
Loomis	MI	43.784	-84.6584
Loomis	NE	40.4783	-99.5077
Loomis	SD	43.7929	-98.1041
Loomis	WA	48.8233	-119.6397
Loon Lake	WA	48.0704	-117.6257
Loop	PA	40.4263	-78.3619
Loop	TX	32.9142	-102.4147
Lopatcong Overlook	NJ	40.6971	-75.1452
Lopezville	TX	26.2453	-98.1537
Lopeño	TX	26.7118	-99.101
Lorain	OH	41.4388	-82.1797
Lorain	PA	40.296	-78.8961
Loraine	IL	40.1526	-91.2215
Loraine	ND	48.8684	-101.5679
Loraine	TX	32.4087	-100.7125
Lorane	PA	40.2942	-75.8482
Lordsburg	NM	32.3438	-108.7021
Lordship	CT	41.153	-73.1142
Lordstown	OH	41.171	-80.8663
Lore	OH	39.9832	-81.4601
Loreauville	LA	30.0588	-91.7388
Lorena	TX	31.3831	-97.2102
Lorenz Park	NY	42.27	-73.776
Lorenzo	IL	41.3457	-88.2223
Lorenzo	NE	41.0576	-103.0821
Lorenzo	TX	33.6703	-101.5361
Loretto	KY	37.642	-85.3931
Loretto	MN	45.0548	-93.6353
Loretto	NE	41.7634	-98.0817
Loretto	PA	40.5084	-78.6351
Loretto	TN	35.081	-87.4395
Lorimor	IA	41.1267	-94.0569
Loring	AK	55.6067	-131.64
Loring Colony	MT	48.7891	-107.9687
Loris	SC	34.0575	-78.8884
Lorraine	KS	38.569	-98.3173
Lorraine	NY	43.7655	-75.9522
Lorton	NE	40.5972	-96.0242
Lorton	VA	38.6987	-77.2166
Los Alamitos	CA	33.7969	-118.0612
Los Alamos	CA	34.7418	-120.2746
Los Alamos	NM	35.894	-106.29
Los Altos	CA	37.3684	-122.0966
Los Altos	TX	27.4905	-99.3858
Los Altos Hills	CA	37.3668	-122.1386
Los Alvarez	TX	26.3859	-98.899
Los Angeles	CA	34.0194	-118.4108
Los Angeles	TX	26.4948	-97.7863
Los Arcos	TX	27.6144	-99.2105
Los Arrieros	TX	26.5158	-99.0845
Los Banos	CA	37.0632	-120.8403
Los Barreras	TX	26.3912	-98.9184
Los Berros	CA	35.0809	-120.545
Los Centenarios	TX	27.6123	-99.213
Los Cerrillos	NM	35.4272	-106.1212
Los Chaves	NM	34.7335	-106.7611
Los Corralitos	TX	27.6412	-99.5575
Los Ebanos	TX	26.2397	-98.5522
Los Fresnos	TX	26.0741	-97.488
Los Gatos	CA	37.2299	-121.9568
Los Huisaches	TX	27.907	-99.4758
Los Héroes	PR	18.3911	-67.1187
Los Indios	TX	26.0499	-97.7348
Los Llanos	PR	18.058	-66.4091
Los Lobos	TX	26.6065	-99.1613
Los Luceros	NM	36.1144	-106.0372
Los Lunas	NM	34.8009	-106.7887
Los Minerales	TX	27.6555	-99.6179
Los Molinos	CA	40.0271	-122.098
Los Nopalitos	TX	27.6195	-99.2056
Los Ojos	NM	36.7385	-106.5617
Los Olivos	CA	34.6615	-120.1174
Los Osos	CA	35.3071	-120.8245
Los Panes	PR	18.1849	-66.0761
Los Prados	PR	18.233	-66.0621
Los Ranchos	CA	35.2127	-120.628
Los Ranchos de Albuquerque	NM	35.162	-106.6457
Los Veteranos I	TX	27.6334	-99.2186
Los Veteranos II	TX	27.7711	-99.4433
Los Ybanez	TX	32.7192	-101.9175
Losantville	IN	40.0235	-85.1835
Lost	OK	36.0006	-95.1223
Lost Bridge	AR	36.3897	-93.9155
Lost Creek	TX	30.3022	-97.8498
Lost Creek	WV	39.1627	-80.3484
Lost Hills	CA	35.6327	-119.6779
Lost Lake Woods	MI	44.7985	-83.4211
Lost Nation	IA	41.9675	-90.8181
Lost Nation	IL	41.912	-89.3685
Lost River	ID	43.6883	-113.6353
Lost Springs	KS	38.5666	-96.9658
Lost Springs	WY	42.7652	-104.9255
Lostant	IL	41.1253	-89.0668
Lostine	OR	45.4867	-117.4295
Lotsee	OK	36.1334	-96.2091
Lott	TX	31.2063	-97.0336
Louann	AR	33.3915	-92.7922
Loudon	NH	43.2818	-71.4651
Loudon	TN	35.7372	-84.3621
Loudonville	NY	42.7097	-73.7631
Loudonville	OH	40.634	-82.2323
Loudoun Valley Estates	VA	38.9805	-77.5092
Loughman	FL	28.238	-81.5698
Louin	MS	32.0752	-89.2732
Louisa	KY	38.1116	-82.6152
Louisa	VA	38.0166	-77.9997
Louisburg	KS	38.6205	-94.6771
Louisburg	MN	45.1645	-96.1711
Louisburg	MO	37.7564	-93.141
Louisburg	NC	36.0987	-78.3008
Louise	MS	32.9814	-90.5904
Louise	TX	29.1131	-96.4124
Louisiana	MO	39.4415	-91.062
Louisville	AL	31.781	-85.5583
Louisville	CO	39.9696	-105.1433
Louisville	GA	32.9929	-82.3972
Louisville	IL	38.7694	-88.5069
Louisville	KS	39.2499	-96.3145
Louisville	KY	38.2247	-85.7406
Louisville	MS	33.1229	-89.0549
Louisville	NE	40.9965	-96.1613
Louisville	OH	40.837	-81.2642
Louisville	TN	35.8227	-84.0527
Louisville/Jefferson County metro	KY	38.1654	-85.6474
Loup	NE	41.2767	-98.9677
Louviers	CO	39.4799	-105.0033
Love Valley	NC	35.9897	-80.9726
Lovejoy	GA	33.4415	-84.3174
Lovelaceville	KY	36.9674	-88.8324
Lovelady	TX	31.1282	-95.4459
Loveland	CO	40.4169	-105.0631
Loveland	IA	41.497	-95.8902
Loveland	OH	39.2677	-84.2688
Loveland	OK	34.305	-98.7713
Loveland Park	OH	39.2958	-84.264
Lovell	OK	36.056	-97.6365
Lovell	WY	44.8358	-108.3919
Lovelock	NV	40.1787	-118.4774
Loves Park	IL	42.3378	-88.9986
Lovettsville	VA	39.2698	-77.6404
Lovilia	IA	41.1347	-92.9079
Loving	NM	32.2862	-104.0978
Loving	TX	33.2578	-98.5219
Lovingston	VA	37.7639	-78.8597
Lovington	IL	39.7151	-88.6337
Lovington	NM	32.9445	-103.3492
Low Moor	IA	41.8029	-90.355
Low Moor	VA	37.7979	-79.869
Low Mountain	AZ	35.9481	-110.1005
Lowden	IA	41.8589	-90.9229
Lowell	AR	36.2559	-94.1534
Lowell	IA	40.8343	-91.4386
Lowell	IN	41.2905	-87.4199
Lowell	KS	37.0513	-94.7027
Lowell	MA	42.639	-71.321
Lowell	MI	42.9346	-85.3462
Lowell	NC	35.2758	-81.1049
Lowell	OH	39.5294	-81.5076
Lowell	OR	43.9201	-122.7818
Lowell	VT	44.7935	-72.4328
Lowell	WI	43.3336	-88.8137
Lowell Point	AK	60.0761	-149.4938
Lowellville	OH	41.0372	-80.5422
Lower Allen	PA	40.2267	-76.9028
Lower Berkshire Valley	NJ	40.9122	-74.614
Lower Brule	SD	44.0741	-99.5838
Lower Burrell	PA	40.5833	-79.718
Lower Elochoman	WA	46.2185	-123.3698
Lower Frisco	NM	33.653	-108.7876
Lower Grand Lagoon	FL	30.1431	-85.7522
Lower Kalskag	AK	61.514	-160.3589
Lower Lake	CA	38.913	-122.607
Lower Salem	OH	39.5651	-81.3925
Lower Santan	AZ	33.1428	-111.7853
Lowes	KY	36.8828	-88.7664
Lowes Island	VA	39.0492	-77.3548
Lowesville	NC	35.4245	-81.0052
Lowgap	NC	36.525	-80.8712
Lowman	ID	44.072	-115.6183
Lowndesboro	AL	32.2764	-86.6108
Lowndesville	SC	34.2099	-82.6476
Lowpoint	IL	40.8728	-89.3137
Lowrey	OK	36.1	-94.9309
Lowry	MN	45.7049	-95.5191
Lowry	MO	38.14	-93.7268
Lowry	SD	45.3156	-99.9812
Lowry Crossing	TX	33.1693	-96.545
Lowrys	SC	34.804	-81.2372
Lowville	NY	43.7866	-75.4878
Loxahatchee Groves	FL	26.7209	-80.2772
Loxley	AL	30.6846	-87.7392
Loyal	OK	35.9728	-98.1182
Loyal	WI	44.7365	-90.4956
Loyalhanna	PA	40.3144	-79.3561
Loyall	KY	36.8519	-83.349
Loyalton	CA	39.6769	-120.2448
Loyola	CA	37.3503	-122.098
Loysville	PA	40.3702	-77.3354
Lozano	TX	26.1896	-97.5437
Loíza	PR	18.4331	-65.878
Lu Verne	IA	42.9095	-94.0836
Luana	IA	43.0594	-91.4557
Lubbock	TX	33.5619	-101.8889
Lubec	ME	44.8551	-66.9899
Lubeck	WV	39.2302	-81.6124
Lublin	WI	45.0749	-90.7238
Lucama	NC	35.6448	-78.0074
Lucan	MN	44.4102	-95.4129
Lucas	IA	41.0324	-93.4616
Lucas	KS	39.0587	-98.5377
Lucas	OH	40.7041	-82.422
Lucas	TX	33.101	-96.5812
Lucas Valley-Marinwood	CA	38.0405	-122.5765
Lucasville	OH	38.874	-82.9903
Lucedale	MS	30.9312	-88.5959
Lucerne	CA	39.0568	-122.7703
Lucerne	IN	40.8659	-86.4038
Lucerne	MO	40.4637	-93.2917
Lucerne	WY	43.718	-108.1847
Lucerne Mines	PA	40.5565	-79.1539
Lucerne Valley	CA	34.4427	-116.9021
Lucien	OK	36.2748	-97.455
Luck	WI	45.5768	-92.4625
Luckey	OH	41.4519	-83.4829
Lucky	LA	32.2441	-93.0133
Ludden	ND	46.008	-98.1248
Ludell	KS	39.8566	-100.9584
Ludington	MI	43.9572	-86.4429
Ludlow	IL	40.3866	-88.1259
Ludlow	KY	39.0887	-84.5485
Ludlow	MO	39.6543	-93.7026
Ludlow	VT	43.4019	-72.6992
Ludlow Falls	OH	39.9981	-84.3392
Ludowici	GA	31.714	-81.7403
Lueders	TX	32.8004	-99.6232
Lufkin	TX	31.3229	-94.729
Lugoff	SC	34.2119	-80.6976
Luis Lloréns Torres	PR	18.0565	-66.5267
Luis Lopez	NM	33.9905	-106.8878
Luis M. Cintrón	PR	18.3014	-65.6378
Lukachukai	AZ	36.4112	-109.2255
Luke	MD	39.4788	-79.0589
Lula	GA	34.3981	-83.6619
Lula	MS	34.4545	-90.4779
Luling	LA	29.8985	-90.3532
Luling	TX	29.6817	-97.6467
Lumber	GA	31.9331	-82.6832
Lumber	PA	40.6579	-77.6012
Lumber Bridge	NC	34.8899	-79.0723
Lumberport	WV	39.3742	-80.3483
Lumberton	MS	31.0059	-89.459
Lumberton	NC	34.6306	-79.0186
Lumberton	NM	36.9328	-106.9354
Lumberton	TX	30.255	-94.208
Lumpkin	GA	32.048	-84.7981
Luna	NM	33.8175	-108.9412
Luna Pier	MI	41.8033	-83.4425
Lund	NV	38.8642	-115.0099
Lunenburg	MA	42.5934	-71.727
Lunenburg	VA	36.9585	-78.2682
Lunenburg	VT	44.4531	-71.6742
Lupton	AZ	35.3547	-109.0528
Lupton	MI	44.4292	-84.0239
Lupus	MO	38.846	-92.454
Luquillo	PR	18.3757	-65.7209
Luray	KS	39.115	-98.6922
Luray	MO	40.4523	-91.8841
Luray	SC	32.8142	-81.2403
Luray	TN	35.6017	-88.5702
Luray	VA	38.6642	-78.4545
Lusby	MD	38.3624	-76.4379
Lushton	NE	40.724	-97.7236
Lusk	WY	42.7613	-104.4584
Lutak	AK	59.4122	-135.589
Lutcher	LA	30.0631	-90.7117
Luther	IA	41.9669	-93.8176
Luther	MI	44.0388	-85.683
Luther	MT	45.285	-109.4161
Luther	OK	35.6682	-97.1905
Luthersburg	PA	41.0498	-78.7132
Luthersville	GA	33.2096	-84.7443
Lutherville	MD	39.424	-76.6177
Lutsen	MN	47.6744	-90.6928
Luttrell	TN	36.2096	-83.7485
Lutz	FL	28.1407	-82.4497
Luverne	AL	31.7189	-86.2691
Luverne	MN	43.6536	-96.2151
Luverne	ND	47.2514	-97.9348
Luxemburg	IA	42.604	-91.0726
Luxemburg	WI	44.5447	-87.7066
Luxora	AR	35.7577	-89.9295
Luyando	PR	18.3575	-67.1553
Luzerne	IA	41.9054	-92.1804
Luzerne	PA	41.2869	-75.8968
Lybrook	NM	36.2241	-107.5579
Lyden	NM	36.1537	-106.0147
Lydia	LA	29.9263	-91.7813
Lydia	SC	34.2865	-80.1185
Lyerly	GA	34.4034	-85.4041
Lyford	IN	39.6468	-87.369
Lyford	TX	26.4146	-97.7893
Lykens	PA	40.5641	-76.6984
Lyle	MN	43.5059	-92.9412
Lyle	WA	45.6956	-121.2805
Lyles	TN	35.9195	-87.345
Lyman	MS	30.5079	-89.1305
Lyman	NE	41.917	-104.0381
Lyman	SC	34.9739	-82.1302
Lyman	UT	38.3966	-111.5893
Lyman	WA	48.5238	-122.0656
Lyman	WY	41.3275	-110.2974
Lynbrook	NY	40.6579	-73.6742
Lynch	KY	36.9642	-82.9143
Lynch	NE	42.8312	-98.4669
Lynchburg	MS	34.962	-90.1071
Lynchburg	OH	39.2395	-83.786
Lynchburg	SC	34.06	-80.077
Lynchburg	VA	37.399	-79.1955
Lynchburg, Moore County	TN	35.2889	-86.3587
Lyncourt	NY	43.0821	-76.1264
Lynd	MN	44.4018	-95.8741
Lynden	WA	48.9499	-122.4548
Lyndhurst	OH	41.5169	-81.4948
Lyndhurst	VA	38.0234	-78.9498
Lyndon	IL	41.7175	-89.924
Lyndon	KS	38.6119	-95.6844
Lyndon	KY	38.263	-85.5879
Lyndon	VT	44.5151	-72.0138
Lyndon Center	VT	44.5406	-72.0156
Lyndon Station	WI	43.7088	-89.8937
Lyndonville	NY	43.3213	-78.3889
Lyndonville	VT	44.535	-72.0006
Lynn	AL	34.0576	-87.5486
Lynn	AR	36.0043	-91.252
Lynn	CO	37.4219	-104.6431
Lynn	IN	40.0487	-84.9425
Lynn	MA	42.4748	-70.962
Lynn Center	IL	41.2946	-90.3591
Lynn Haven	FL	30.2336	-85.6369
Lynndyl	UT	39.5086	-112.3934
Lynnfield	MA	42.5341	-71.0383
Lynnview	KY	38.1791	-85.7112
Lynnville	IA	41.5729	-92.7869
Lynnville	IL	39.6858	-90.346
Lynnville	IN	38.1991	-87.3175
Lynnville	TN	35.3781	-87.0054
Lynnwood	WA	47.829	-122.3007
Lynnwood-Pricedale	PA	40.1301	-79.8519
Lynwood	CA	33.924	-118.2017
Lynwood	IL	41.5226	-87.5505
Lynxville	WI	43.2527	-91.0494
Lyon	MS	34.2169	-90.5432
Lyon Mountain	NY	44.7183	-73.8663
Lyons	CO	40.2231	-105.2687
Lyons	GA	32.2049	-82.3212
Lyons	IL	41.8122	-87.8186
Lyons	IN	38.9884	-87.0812
Lyons	KS	38.3461	-98.2047
Lyons	MI	42.9865	-84.9442
Lyons	NE	41.9359	-96.4723
Lyons	NJ	40.6808	-74.5484
Lyons	NY	43.0635	-76.991
Lyons	OH	41.7005	-84.0719
Lyons	OR	44.7793	-122.6118
Lyons	PA	40.4806	-75.7589
Lyons	SD	43.7249	-96.8662
Lyons	TX	30.4088	-96.5392
Lyons	WI	42.6482	-88.3601
Lyons Falls	NY	43.617	-75.3616
Lyons Switch	OK	35.789	-94.6853
Lytle	TX	29.2346	-98.7937
Lytle Creek	CA	34.2499	-117.5044
Lytton	IA	42.4233	-94.8609
Maalaea	HI	20.8022	-156.4887
Mabank	TX	32.3719	-96.1095
Mabel	MN	43.5198	-91.7681
Maben	MS	33.5542	-89.081
Mabie	CA	39.7771	-120.5447
Mableton	GA	33.8145	-84.5657
Mabscott	WV	37.769	-81.2133
Mabton	WA	46.2115	-119.9939
MacArthur	WV	37.7479	-81.2025
MacDonnell Heights	NY	41.7165	-73.8606
Macclenny	FL	30.281	-82.1253
Macclesfield	NC	35.7523	-77.6697
Macdoel	CA	41.8262	-122.0059
Macdona	TX	29.3208	-98.6997
Mace	IN	40.009	-86.7978
Macedon	NY	43.0648	-77.3003
Macedonia	AL	33.4031	-88.2392
Macedonia	IA	41.1923	-95.4265
Macedonia	IL	38.0543	-88.7033
Macedonia	OH	41.3149	-81.5016
Maceo	KY	37.8563	-86.9936
Machesney Park	IL	42.3677	-89.0245
Machias	ME	44.7006	-67.4786
Machias	NY	42.4136	-78.4871
Machias	WA	47.9918	-122.0517
Mack	OH	39.1492	-84.6795
Mackay	ID	43.912	-113.6127
Mackey	IN	38.252	-87.391
Mackeyville	PA	41.0537	-77.4637
Mackinac Island	MI	45.8602	-84.6258
Mackinaw	IL	40.5339	-89.3555
Mackinaw	MI	45.7839	-84.7566
Macks Creek	MO	37.9635	-92.9669
Macksburg	IA	41.2147	-94.1851
Macksburg	OH	39.6311	-81.4568
Macksville	KS	37.9572	-98.9689
Mackville	KY	37.7341	-85.0697
Macomb	IL	40.4701	-90.6831
Macomb	OK	35.1479	-97.0087
Macon	IL	39.7087	-88.9967
Macon	MO	39.7422	-92.4706
Macon	MS	33.1221	-88.5567
Macon	NC	36.4402	-78.0833
Macon-Bibb County	GA	32.8088	-83.6942
Macopin	NJ	41.0269	-74.38
Macungie	PA	40.5159	-75.5541
Macy	IN	40.9581	-86.1288
Macy	NE	42.1159	-96.3666
Mad River	CA	40.4325	-123.4921
Madaket	MA	41.2824	-70.1833
Madawaska	ME	47.3424	-68.3334
Maddock	ND	47.9624	-99.5293
Madeira	OH	39.1851	-84.3731
Madeira Beach	FL	27.7956	-82.7916
Madelia	MN	44.0482	-94.4199
Madeline	CA	41.0514	-120.4754
Madera	CA	36.9658	-120.0862
Madera	PA	40.8292	-78.4303
Madera Acres	CA	37.0127	-120.0797
Madera Ranchos	CA	36.9279	-119.8773
Madill	OK	34.0871	-96.7747
Madison	AL	34.7105	-86.7623
Madison	AR	35.018	-90.7311
Madison	CA	38.675	-121.9703
Madison	FL	30.4715	-83.4135
Madison	GA	33.579	-83.476
Madison	IL	38.6863	-90.1018
Madison	IN	38.7588	-85.3971
Madison	KS	38.1336	-96.1372
Madison	MD	38.5089	-76.2042
Madison	ME	44.8078	-69.8504
Madison	MN	45.0128	-96.1891
Madison	MO	39.4755	-92.2138
Madison	MS	32.4739	-90.1309
Madison	NC	36.394	-79.976
Madison	NE	41.8283	-97.4567
Madison	NJ	40.758	-74.4178
Madison	NY	42.8977	-75.5123
Madison	OH	41.7723	-81.053
Madison	PA	40.2456	-79.6749
Madison	SD	44.0062	-97.1085
Madison	VA	38.3794	-78.2586
Madison	WI	43.0878	-89.4299
Madison	WV	38.0642	-81.7949
Madison Center	CT	41.2802	-72.6023
Madison Heights	MI	42.5073	-83.1034
Madison Heights	VA	37.4503	-79.1082
Madison Lake	MN	44.2081	-93.8179
Madison Park	NJ	40.446	-74.2964
Madison Place	OH	39.1553	-84.3765
Madisonburg	PA	40.9268	-77.5186
Madisonville	KY	37.341	-87.5035
Madisonville	LA	30.3985	-90.166
Madisonville	TN	35.5232	-84.363
Madisonville	TX	30.954	-95.9093
Madras	OR	44.6639	-121.1604
Madrid	AL	31.0356	-85.3992
Madrid	IA	41.8757	-93.8205
Madrid	NE	40.8524	-101.5279
Madrid	NM	35.4033	-106.1538
Madrid	NY	44.7474	-75.1294
Madrone	NM	34.5792	-106.7285
Maeser	UT	40.4718	-109.5786
Maeystown	IL	38.2297	-90.231
Magalia	CA	39.8188	-121.6077
Magas Arriba	PR	18.0234	-66.7664
Magazine	AR	35.1539	-93.8079
Magdalena	NM	34.1095	-107.2318
Magee	MS	31.873	-89.734
Maggie Valley	NC	35.5248	-83.0628
Magna metro	UT	40.7595	-112.1827
Magness	AR	35.7031	-91.4822
Magnet	NE	42.4561	-97.4693
Magnet Cove	AR	34.4492	-92.8377
Magnetic Springs	OH	40.3537	-83.2627
Magnolia	AR	33.2767	-93.2262
Magnolia	DE	39.0714	-75.476
Magnolia	IA	41.6927	-95.8741
Magnolia	IL	41.1141	-89.1958
Magnolia	KY	37.4565	-85.7347
Magnolia	MN	43.6441	-96.0753
Magnolia	MS	31.1612	-90.4695
Magnolia	NC	34.8962	-78.0533
Magnolia	NJ	39.8562	-75.0364
Magnolia	OH	40.6531	-81.2928
Magnolia	TX	30.213	-95.7426
Magnolia Beach	TX	28.5605	-96.5496
Magnolia Springs	AL	30.4034	-87.7759
Maguayo	PR	18.01	-67.0854
Mahaffey	PA	40.8739	-78.7271
Mahanoy	PA	40.8126	-76.1382
Maharishi Vedic	IA	41.0545	-92.0146
Mahaska	KS	39.9873	-97.3536
Mahinahina	HI	20.9546	-156.6573
Mahnomen	MN	46.7731	-92.5418
Mahomet	IL	40.1901	-88.3895
Mahopac	NY	41.3697	-73.7407
Mahtomedi	MN	45.0583	-92.9702
Mahtowa	MN	46.5517	-92.6361
Maiden	NC	35.5915	-81.2315
Maiden Rock	WI	44.5679	-92.3093
Maili	HI	21.4144	-158.1748
Maine	WI	45.058	-89.6813
Mainesburg	PA	41.782	-76.9947
Maineville	OH	39.3195	-84.1851
Mainville	PA	40.9826	-76.3695
Maish Vaya	AZ	32.1703	-112.1342
Maitland	FL	28.6296	-81.3729
Maitland	MO	40.2021	-95.0779
Maitland	PA	40.6237	-77.4993
Maize	KS	37.7749	-97.4591
Makaha	HI	21.4677	-158.2164
Makaha Valley	HI	21.4844	-158.1843
Makakilo	HI	21.359	-158.0812
Makanda	IL	37.6203	-89.2371
Makawao	HI	20.848	-156.319
Makemie Park	VA	37.9106	-75.5845
Makena	HI	20.624	-156.4286
Makoti	ND	47.9633	-101.8029
Malabar	FL	27.9871	-80.5824
Malad	ID	42.1899	-112.2497
Malaga	CA	36.6816	-119.7318
Malaga	NJ	39.5797	-75.0564
Malaga	NM	32.2209	-104.066
Malakoff	TX	32.1733	-96.021
Malcolm	AL	31.1988	-88.0006
Malcolm	NE	40.909	-96.8661
Malcom	IA	41.7061	-92.5553
Malden	IL	41.425	-89.3698
Malden	IN	41.3767	-87.028
Malden	MA	42.4294	-71.0587
Malden	MO	36.601	-89.9975
Malden	WA	47.2296	-117.4731
Malden	WV	38.3008	-81.558
Malden-on-Hudson	NY	42.0932	-73.9365
Malibu	CA	34.0259	-118.7596
Malin	OR	42.0134	-121.4097
Malinta	OH	41.3196	-84.0354
Mallard	IA	42.9394	-94.6834
Mallard Bay	OK	35.8622	-95.2638
Mallory	WV	37.7276	-81.8183
Mallow	VA	37.7663	-79.9725
Malmo	NE	41.2665	-96.7209
Malmstrom AFB	MT	47.5058	-111.1825
Malo	WA	48.7997	-118.612
Malone	FL	30.959	-85.1622
Malone	NY	44.8482	-74.2896
Malone	TX	31.9173	-96.8947
Malone	WA	46.9842	-123.2966
Malott	WA	48.2918	-119.6956
Maloy	IA	40.6706	-94.4096
Malta	ID	42.3075	-113.3697
Malta	IL	41.9295	-88.8712
Malta	MT	48.3555	-107.8702
Malta	OH	39.6511	-81.8632
Malta Bend	MO	39.194	-93.3635
Maltby	WA	47.8021	-122.1062
Malvern	AL	31.1437	-85.523
Malvern	AR	34.3736	-92.8213
Malvern	IA	41.0037	-95.5841
Malvern	OH	40.6895	-81.1804
Malvern	PA	40.0331	-75.5154
Malverne	NY	40.6745	-73.6721
Malverne Park Oaks	NY	40.6817	-73.6644
Mamanasco Lake	CT	41.3182	-73.5298
Mamaroneck	NY	40.9365	-73.7261
Mamers	NC	35.4113	-78.9366
Mammoth	AZ	32.6852	-110.7293
Mammoth	MT	45.6692	-112.0177
Mammoth	PA	40.1987	-79.4629
Mammoth	WY	44.9732	-110.6929
Mammoth Lakes	CA	37.6244	-118.9884
Mammoth Spring	AR	36.4924	-91.5411
Mamou	LA	30.6349	-92.4179
Man	WV	37.7439	-81.8804
Manahawkin	NJ	39.6899	-74.2427
Manalapan	FL	26.5666	-80.0402
Manasota Key	FL	26.924	-82.3531
Manasquan	NJ	40.1124	-74.0382
Manassa	CO	37.1738	-105.9373
Manassas	GA	32.1611	-82.024
Manassas	VA	38.7468	-77.4826
Manassas Park	VA	38.7694	-77.4423
Manatee Road	FL	29.5145	-82.9192
Manatí	PR	18.4313	-66.4771
Manawa	WI	44.4615	-88.9205
Mancelona	MI	44.9024	-85.0613
Manchaca	TX	30.1352	-97.8364
Manchester	CA	38.9744	-123.691
Manchester	CT	41.7796	-72.5202
Manchester	GA	32.8591	-84.6344
Manchester	IA	42.4853	-91.4561
Manchester	IL	39.5423	-90.3303
Manchester	IN	39.1511	-85.0076
Manchester	KS	39.0933	-97.3202
Manchester	KY	37.1481	-83.7638
Manchester	MD	39.6532	-76.8867
Manchester	MI	42.1483	-84.0346
Manchester	MN	43.7254	-93.4509
Manchester	MO	38.583	-90.5064
Manchester	NH	42.9849	-71.4441
Manchester	NY	42.9681	-77.2316
Manchester	OH	38.6892	-83.6066
Manchester	OK	36.9945	-98.0351
Manchester	PA	40.0612	-76.7194
Manchester	TN	35.4641	-86.0729
Manchester	VA	37.4891	-77.5439
Manchester	VT	43.16	-73.0671
Manchester	WA	47.5471	-122.5412
Manchester Center	VT	43.1884	-73.0352
Mancos	CO	37.3466	-108.2938
Mandan	ND	46.8295	-100.8871
Mandaree	ND	47.7451	-102.6976
Manderson	WY	44.2698	-107.9642
Manderson-White Horse Creek	SD	43.235	-102.4915
Mandeville	LA	30.3767	-90.1011
Manele	HI	20.742	-156.9012
Mangham	LA	32.3093	-91.7794
Mango	FL	27.9922	-82.3073
Mangonia Park	FL	26.7586	-80.0761
Mangum	OK	34.8786	-99.5039
Manhasset	NY	40.785	-73.6949
Manhasset Hills	NY	40.7591	-73.6809
Manhattan	IL	41.4202	-87.9807
Manhattan	KS	39.1883	-96.6059
Manhattan	MT	45.8586	-111.3303
Manhattan Beach	CA	33.9009	-118.4207
Manhattan Beach	MN	46.7356	-94.1436
Manheim	PA	40.1633	-76.396
Manila	AR	35.8849	-90.1654
Manila	CA	40.8509	-124.1632
Manila	UT	40.9922	-109.721
Manilla	IA	41.8926	-95.2345
Manilla	IN	39.5727	-85.622
Manistee	MI	44.2453	-86.3275
Manistee Lake	MI	44.7725	-85.0235
Manistique	MI	45.9597	-86.251
Manito	IL	40.4201	-89.7806
Manitou	KY	37.374	-87.5755
Manitou	OK	34.5072	-98.981
Manitou Beach-Devils Lake	MI	41.9823	-84.2803
Manitou Springs	CO	38.8575	-104.9129
Manitowoc	WI	44.098	-87.6789
Mankato	KS	39.7873	-98.2083
Mankato	MN	44.1711	-93.9764
Manley	NE	40.9184	-96.1657
Manley Hot Springs	AK	65.0188	-150.6453
Manlius	IL	41.4556	-89.6692
Manlius	NY	43.0014	-75.9822
Manly	IA	43.2883	-93.2008
Mannford	OK	36.1329	-96.3304
Manning	IA	41.9096	-95.0644
Manning	ND	47.231	-102.7704
Manning	SC	33.6933	-80.2168
Mannington	WV	39.5287	-80.3405
Manns Choice	PA	40.0033	-78.5908
Manns Harbor	NC	35.8985	-75.7807
Mannsville	NY	43.7178	-76.0668
Mannsville	OK	34.1831	-96.8889
Manokotak	AK	58.7273	-158.9064
Manor	GA	31.1031	-82.5667
Manor	PA	40.3459	-79.6693
Manor	TX	30.3542	-97.5583
Manor Creek	KY	38.2979	-85.5882
Manorhaven	NY	40.8389	-73.7108
Manorville	NY	40.8623	-72.7875
Manorville	PA	40.7878	-79.5208
Mansfield	AR	35.0639	-94.2343
Mansfield	GA	33.518	-83.7349
Mansfield	IL	40.212	-88.5087
Mansfield	LA	32.0353	-93.6997
Mansfield	MO	37.1098	-92.581
Mansfield	OH	40.7667	-82.5308
Mansfield	PA	41.8062	-77.0784
Mansfield	SD	45.2465	-98.5582
Mansfield	TX	32.5692	-97.1205
Mansfield	WA	47.8119	-119.638
Mansfield Center	CT	41.7671	-72.1868
Mansfield Center	MA	42.022	-71.2178
Mansión del Mar	PR	18.4469	-66.1786
Mansión del Sol	PR	18.437	-66.1937
Manson	IA	42.5286	-94.5401
Manson	WA	47.8743	-120.1623
Mansura	LA	31.0673	-92.0528
Mantachie	MS	34.3213	-88.5026
Mantador	ND	46.1655	-96.9779
Manteca	CA	37.7928	-121.2261
Mantee	MS	33.7209	-89.0587
Manteno	IL	41.2478	-87.8443
Manteo	NC	35.8986	-75.6513
Manter	KS	37.5245	-101.8832
Manti	UT	39.2665	-111.6353
Mantoloking	NJ	40.0567	-74.0482
Manton	CA	40.4267	-121.8504
Manton	MI	44.4113	-85.4005
Mantorville	MN	44.0652	-92.7472
Mantua	OH	41.282	-81.2224
Mantua	UT	41.498	-111.9357
Mantua	VA	38.8517	-77.2575
Manuel Garcia	TX	26.3337	-98.7016
Manuel Garcia II	TX	26.3126	-98.6913
Manuelito	NM	35.4387	-108.9946
Manvel	ND	48.0728	-97.1779
Manvel	TX	29.4854	-95.3623
Manville	NJ	40.5413	-74.5893
Manville	SC	34.1598	-80.2974
Manville	WY	42.7794	-104.6174
Many	LA	31.5661	-93.4772
Many Farms	AZ	36.3429	-109.6376
Manzanita	OR	45.7166	-123.9351
Manzano	NM	34.6437	-106.3671
Manzano Springs	NM	34.9614	-106.2326
Manzanola	CO	38.1088	-103.8668
Maple	MI	44.8556	-85.8573
Maple Bluff	WI	43.1174	-89.371
Maple Falls	WA	48.9188	-122.0912
Maple Glen	PA	40.1778	-75.1792
Maple Grove	MI	44.7091	-85.8537
Maple Grove	MN	45.1128	-93.463
Maple Heights	OH	41.409	-81.5629
Maple Heights-Lake Desire	WA	47.4369	-122.093
Maple Hill	KS	39.0854	-96.028
Maple Lake	MN	45.2326	-94.0095
Maple Park	IL	41.9108	-88.6061
Maple Plain	MN	45.0086	-93.6624
Maple Rapids	MI	43.1086	-84.6859
Maple Ridge	OH	40.9125	-81.0484
Maple Valley	WA	47.3671	-122.0348
Maples	IN	41.0109	-84.968
Maplesville	AL	32.7844	-86.8797
Mapleton	IA	42.1673	-95.7909
Mapleton	IL	40.573	-89.7247
Mapleton	KS	38.0157	-94.8841
Mapleton	ME	46.6808	-68.1512
Mapleton	MN	43.9271	-93.9553
Mapleton	ND	46.8915	-97.0533
Mapleton	OR	44.0334	-123.8648
Mapleton	PA	40.392	-77.9416
Mapleton	UT	40.1188	-111.5742
Mapletown	PA	39.8052	-79.9401
Mapleview	MN	43.6901	-92.974
Mapleville	MD	39.5357	-77.6462
Maplewood	MN	45.019	-93.0311
Maplewood	MO	38.6121	-90.3239
Maplewood	WA	47.3764	-122.5655
Maplewood Park	OH	41.1393	-80.5798
Mappsburg	VA	37.5805	-75.7549
Mappsville	VA	37.8434	-75.5688
Maquoketa	IA	42.0605	-90.6639
Maquon	IL	40.798	-90.1632
Mar-Mac	NC	35.3308	-78.057
Maramec	OK	36.2419	-96.6805
Marana	AZ	32.4659	-111.1354
Marathon	FL	24.7323	-81.0251
Marathon	IA	42.8602	-94.9829
Marathon	NY	42.4448	-76.0362
Marathon	OH	39.1453	-84.0062
Marathon	TX	30.2209	-103.2366
Marathon	WI	44.939	-89.8501
Marble	CO	39.0717	-107.1907
Marble	MN	47.3318	-93.29
Marble	NC	35.177	-83.9265
Marble	OK	35.5839	-94.8174
Marble Cliff	OH	39.9855	-83.0613
Marble Falls	TX	30.5602	-98.2773
Marble Hill	MO	37.3025	-89.9818
Marble Rock	IA	42.9646	-92.8678
Marblehead	MA	42.4956	-70.8358
Marblehead	OH	41.5349	-82.724
Marblemount	WA	48.5418	-121.4396
Marbleton	WY	42.5574	-110.1005
Marbury	AL	32.673	-86.4637
Marceline	MO	39.7175	-92.9474
Marcelline	IL	40.1185	-91.3683
Marcellus	MI	42.0249	-85.8139
Marcellus	NY	42.9837	-76.3405
March ARB	CA	33.8892	-117.2777
Marco Island	FL	25.932	-81.7048
Marco Shores-Hammock Bay	FL	25.9957	-81.6959
Marcola	OR	44.1751	-122.8582
Marcus	IA	42.8224	-95.8068
Marcus	WA	48.6643	-118.06
Marcus Hook	PA	39.8129	-75.4162
Marcy	NY	43.1314	-75.2557
Mardela Springs	MD	38.4595	-75.7571
Marengo	IA	41.7962	-92.0681
Marengo	IL	42.2465	-88.5975
Marengo	IN	38.3712	-86.3428
Marengo	OH	40.4008	-82.811
Marengo	WI	46.4219	-90.8081
Marenisco	MI	46.3737	-89.712
Marfa	TX	30.3107	-104.0255
Margaret	AL	33.6729	-86.4639
Margaretville	NY	42.1453	-74.6507
Margate	FL	26.248	-80.2112
Margate	NJ	39.3309	-74.5068
Maria Stein	OH	40.4003	-84.4792
Mariah Hill	IN	38.1655	-86.9269
Marianna	AR	34.7736	-90.7675
Marianna	FL	30.7614	-85.2563
Marianna	PA	40.0128	-80.1121
Marianne	PA	41.2447	-79.433
Mariano Colón	PR	18.0287	-66.3356
Mariaville Lake	NY	42.8248	-74.1303
Maribel	WI	44.2786	-87.8021
Maricao	PR	18.1818	-66.9774
Maricopa	AZ	33.0419	-111.9993
Maricopa	CA	35.0509	-119.4066
Maricopa Colony	AZ	33.3626	-112.2268
Marie	AR	35.6129	-90.083
Mariemont	OH	39.1425	-84.379
Marienthal	KS	38.4891	-101.22
Marienville	PA	41.4688	-79.1181
Marietta	GA	33.9536	-84.5425
Marietta	IL	40.4995	-90.393
Marietta	IN	39.4406	-85.8811
Marietta	MN	45.0105	-96.4189
Marietta	MS	34.5	-88.4726
Marietta	NC	34.3682	-79.1249
Marietta	OH	39.4232	-81.4464
Marietta	OK	33.9362	-97.1247
Marietta	PA	40.057	-76.5517
Marietta	TX	33.1735	-94.5425
Marietta-Alderwood	WA	48.7881	-122.5552
Marin	CA	37.8712	-122.5137
Marina	CA	36.6803	-121.7894
Marina del Rey	CA	33.9764	-118.4509
Marine	IL	38.7865	-89.7786
Marine	MI	42.7143	-82.5028
Marine View	WA	46.9637	-119.3508
Marine on St. Croix	MN	45.1909	-92.7784
Marineland	FL	29.6695	-81.2148
Marinette	WI	45.0868	-87.6324
Maringouin	LA	30.4908	-91.5186
Marion	AL	32.632	-87.3173
Marion	AR	35.2042	-90.2067
Marion	IA	42.0454	-91.5862
Marion	IL	37.7344	-88.9412
Marion	IN	40.55	-85.6604
Marion	KS	38.3533	-97.0078
Marion	KY	37.3317	-88.0812
Marion	LA	32.8979	-92.2404
Marion	MI	44.0998	-85.1409
Marion	MN	43.9431	-92.3531
Marion	MS	32.4302	-88.6518
Marion	MT	48.0865	-114.6796
Marion	NC	35.6776	-82.0013
Marion	ND	46.6112	-98.3387
Marion	NY	43.142	-77.194
Marion	OH	40.5967	-83.1232
Marion	OR	44.7512	-122.9277
Marion	PA	39.8606	-77.7015
Marion	SC	34.1787	-79.3957
Marion	SD	43.4236	-97.2605
Marion	TX	29.5726	-98.1429
Marion	UT	40.681	-111.2773
Marion	VA	36.8374	-81.5157
Marion	WI	44.6773	-88.9024
Marion Center	MA	41.6966	-70.7555
Marion Center	PA	40.7705	-79.0472
Marion Heights	PA	40.8037	-76.4643
Marion Oaks	FL	29.0013	-82.1953
Marionville	MO	37.0022	-93.6356
Mariposa	CA	37.4912	-119.9732
Marissa	IL	38.2497	-89.7714
Marist College	NY	41.7222	-73.9333
Mark	IL	41.2623	-89.255
Marked Tree	AR	35.5279	-90.4266
Markesan	WI	43.7108	-88.9912
Markham	IL	41.6	-87.6905
Markham	TX	28.9625	-96.064
Markham	WA	46.9142	-123.9879
Markle	IN	40.8295	-85.342
Markleeville	CA	38.684	-119.8227
Marklesburg	PA	40.384	-78.1686
Markleville	IN	39.9763	-85.6167
Markleysburg	PA	39.7361	-79.4519
Marks	MS	34.2535	-90.2722
Marksboro	NJ	40.9793	-74.9025
Marksville	LA	31.1254	-92.0651
Marland	OK	36.561	-97.1528
Marlboro	MD	38.8349	-76.7688
Marlboro	NJ	39.4871	-75.3246
Marlboro	NY	41.6038	-73.9772
Marlboro	OH	40.9506	-81.2169
Marlboro Meadows	MD	38.8419	-76.712
Marlborough	MA	42.3496	-71.5472
Marlborough	MO	38.5683	-90.3392
Marlborough	NH	42.905	-72.2117
Marlene	OR	45.5173	-122.8199
Marlette	MI	43.3264	-83.0805
Marley	IL	41.5482	-87.926
Marlin	PA	40.679	-76.244
Marlin	TX	31.308	-96.8932
Marlinton	WV	38.2241	-80.0875
Marlow	OK	34.6311	-97.9567
Marlow Heights	MD	38.8211	-76.9443
Marlton	MD	38.7611	-76.7865
Marlton	NJ	39.9019	-74.9293
Marmaduke	AR	36.19	-90.3851
Marmarth	ND	46.3012	-103.9346
Marmet	WV	38.2457	-81.5754
Marmora	NJ	39.2587	-74.6574
Marne	IA	41.4489	-95.1109
Marne	OH	40.0738	-82.3029
Maroa	IL	40.0365	-88.9562
Marquand	MO	37.4288	-90.1674
Marquette	IA	43.0431	-91.1925
Marquette	KS	38.5558	-97.8344
Marquette	MI	46.5507	-87.3958
Marquette	NE	41.0063	-98.0098
Marquette	WI	43.7464	-89.1384
Marquette Heights	IL	40.6184	-89.6047
Marquez	TX	31.2361	-96.2574
Marrero	LA	29.8857	-90.1132
Marriott-Slaterville	UT	41.2611	-112.0363
Marrowbone	KY	36.8348	-85.5031
Marrowstone	WA	48.032	-122.684
Mars	PA	40.697	-80.0141
Mars Hill	ME	46.5192	-67.8697
Mars Hill	NC	35.8282	-82.5486
Marseilles	IL	41.2822	-88.6814
Marseilles	OH	40.701	-83.3923
Marshall	AK	61.8716	-162.0609
Marshall	AR	35.9085	-92.6465
Marshall	IL	39.3995	-87.6912
Marshall	IN	39.8477	-87.1868
Marshall	MI	42.2626	-84.9587
Marshall	MN	44.4491	-95.7892
Marshall	MO	39.1151	-93.2025
Marshall	NC	35.7986	-82.68
Marshall	OK	36.1497	-97.6232
Marshall	TX	32.5392	-94.3532
Marshall	VA	38.866	-77.8371
Marshall	WI	43.1705	-89.0626
Marshallberg	NC	34.726	-76.5136
Marshallton	PA	40.7851	-76.5365
Marshalltown	IA	42.0343	-92.9063
Marshallville	GA	32.4586	-83.9398
Marshallville	NJ	39.2927	-74.7705
Marshallville	OH	40.8996	-81.7329
Marshfield	IN	40.2512	-87.4524
Marshfield	MA	42.1022	-70.6894
Marshfield	MO	37.3422	-92.911
Marshfield	VT	44.3534	-72.3497
Marshfield	WI	44.6633	-90.1717
Marshfield Hills	MA	42.1433	-70.7291
Marshville	NC	34.9862	-80.369
Marsing	ID	43.5464	-116.8104
Marston	MO	36.5172	-89.6058
Mart	TX	31.5415	-96.8306
Martell	CA	38.3673	-120.8072
Martell	NE	40.6389	-96.7588
Martelle	IA	42.0204	-91.3578
Martensdale	IA	41.3738	-93.7388
Martha	OK	34.726	-99.3867
Martha Lake	WA	47.8447	-122.2331
Marthasville	MO	38.6309	-91.058
Marthaville	LA	31.738	-93.39
Martin	GA	34.4858	-83.1975
Martin	KY	37.5668	-82.7603
Martin	LA	32.0999	-93.2191
Martin	MI	42.537	-85.639
Martin	MT	48.3931	-114.031
Martin	ND	47.8268	-100.1153
Martin	NE	41.2581	-101.709
Martin	SD	43.1749	-101.7323
Martin	TN	36.3379	-88.8514
Martin Lake	MN	45.3834	-93.0899
Martin's Additions	MD	38.9796	-77.0692
Martindale	TX	29.845	-97.8383
Martinez	CA	37.9981	-122.1144
Martinez	GA	33.5204	-82.1012
Martinez	TX	26.4222	-98.7529
Martinez Lake	AZ	32.9755	-114.4682
Martins Creek	PA	40.7827	-75.1902
Martins Ferry	OH	40.1043	-80.7291
Martinsburg	IA	41.1788	-92.2519
Martinsburg	IN	38.4428	-86.0249
Martinsburg	MO	39.101	-91.6473
Martinsburg	NE	42.5086	-96.832
Martinsburg	OH	40.2698	-82.3544
Martinsburg	PA	40.3109	-78.3243
Martinsburg	WV	39.4578	-77.9782
Martinsburg Junction	PA	40.3102	-78.3365
Martinsdale	MT	46.4547	-110.312
Martinsdale Colony	MT	46.4896	-110.2605
Martinsville	IL	39.3384	-87.8809
Martinsville	IN	39.4147	-86.4317
Martinsville	NJ	40.6029	-74.5758
Martinsville	OH	39.323	-83.8123
Martinsville	VA	36.6835	-79.8636
Martinton	IL	40.9153	-87.7264
Martorell	PR	18.073	-65.8977
Marty	SD	42.9965	-98.4302
Marueño	PR	18.0584	-66.6569
Marvel	CO	37.1112	-108.1263
Marvell	AR	34.5563	-90.9153
Marvin	NC	34.9996	-80.8167
Marvin	SD	45.2605	-96.9154
Mary Esther	FL	30.4117	-86.659
Maryd	PA	40.7594	-76.0557
Marydel	MD	39.1131	-75.7495
Maryhill	WA	45.6928	-120.8072
Maryhill Estates	KY	38.2664	-85.6532
Maryland	MD	39.1016	-76.8052
Maryland Heights	MO	38.7168	-90.4718
Maryland Park	MD	38.889	-76.9076
Marysvale	UT	38.4366	-112.262
Marysville	CA	39.1515	-121.5834
Marysville	IA	41.1808	-92.9538
Marysville	KS	39.8437	-96.6389
Marysville	MI	42.9085	-82.481
Marysville	MT	46.7502	-112.3027
Marysville	OH	40.228	-83.3594
Marysville	PA	40.3376	-76.9321
Marysville	WA	48.0802	-122.1543
Maryville	IL	38.7288	-89.9663
Maryville	MO	40.3425	-94.87
Maryville	TN	35.748	-83.98
María Antonia	PR	17.9783	-66.8899
Masaryktown	FL	28.4418	-82.4607
Mascot	TN	36.0687	-83.7639
Mascotte	FL	28.6043	-81.9055
Mascoutah	IL	38.5181	-89.8
Mashantucket	CT	41.4645	-71.9748
Mashpee Neck	MA	41.6127	-70.4679
Maskell	NE	42.6904	-96.9809
Mason	IA	43.1486	-93.1998
Mason	IL	38.9543	-88.6271
Mason	MI	42.5807	-84.4423
Mason	NE	41.2222	-99.2988
Mason	OH	39.3517	-84.302
Mason	TN	35.4128	-89.5412
Mason	TX	30.7477	-99.2286
Mason	WI	46.4363	-91.0598
Mason	WV	39.0165	-82.033
Mason Neck	VA	38.651	-77.1705
Masontown	PA	39.8487	-79.9087
Masontown	WV	39.5512	-79.8003
Masonville	IA	42.4798	-91.5915
Masonville	KY	37.6721	-87.0561
Mass	MI	46.7616	-89.0849
Massac	KY	37.0321	-88.6862
Massanetta Springs	VA	38.395	-78.8316
Massanutten	VA	38.4111	-78.7279
Massapequa	NY	40.6683	-73.4715
Massapequa Park	NY	40.6809	-73.4497
Massena	IA	41.2506	-94.7699
Massena	NY	44.929	-74.893
Massieville	OH	39.2631	-82.9659
Massillon	OH	40.7845	-81.5252
Masthope	PA	41.5166	-75.0254
Mastic	NY	40.8097	-72.848
Mastic Beach	NY	40.7657	-72.8367
Masury	OH	41.2085	-80.537
Matador	TX	34.0151	-100.8211
Matagorda	TX	28.6965	-95.9666
Matamoras	PA	41.3666	-74.6997
Matamoras (New Matamoras)	OH	39.5184	-81.0733
Matawan	NJ	40.411	-74.2365
Matewan	WV	37.6223	-82.1593
Matfield Green	KS	38.1597	-96.562
Matheny	CA	36.1706	-119.3516
Matheny	WV	37.6635	-81.5986
Mather	CA	38.5484	-121.2838
Mather	PA	39.9356	-80.0745
Matherville	IL	41.2591	-90.6059
Matheson	CO	39.1683	-103.977
Mathews	LA	29.6822	-90.5559
Mathews	VA	37.4433	-76.3277
Mathis	TX	28.0909	-97.817
Mathiston	MS	33.5389	-89.1259
Matinecock	NY	40.8594	-73.5805
Matlacha	FL	26.6364	-82.0766
Matlacha Isles-Matlacha Shores	FL	26.6293	-82.0587
Matlock	IA	43.2443	-95.9344
Matoaca	VA	37.2323	-77.4675
Matoaka	WV	37.4182	-81.2418
Mattapoisett Center	MA	41.672	-70.7992
Mattawa	WA	46.7364	-119.9053
Mattawamkeag	ME	45.5177	-68.3517
Mattawan	MI	42.2156	-85.7958
Mattawana	PA	40.4968	-77.7273
Matteson	IL	41.5089	-87.746
Matthews	GA	33.2193	-82.3017
Matthews	IN	40.3875	-85.4978
Matthews	MO	36.7568	-89.5675
Matthews	NC	35.1198	-80.7097
Mattituck	NY	41.0073	-72.5435
Mattoon	IL	39.4778	-88.3622
Mattoon	WI	45.0046	-89.0411
Mattydale	NY	43.0992	-76.1388
Mauckport	IN	38.025	-86.1993
Maud	OK	35.1335	-96.778
Maud	TX	33.3299	-94.3461
Maugansville	MD	39.6937	-77.7472
Mauldin	SC	34.781	-82.3042
Maumee	OH	41.5711	-83.6663
Maumelle	AR	34.8523	-92.4
Mauna Loa Estates	HI	19.4274	-155.2213
Maunabo	PR	18.0063	-65.9012
Maunaloa	HI	21.1334	-157.2122
Maunawili	HI	21.3667	-157.7713
Maunie	IL	38.0352	-88.0453
Maupin	OR	45.1707	-121.0884
Maurertown	VA	38.9318	-78.4643
Maurice	IA	42.9661	-96.182
Maurice	LA	30.1041	-92.1211
Mauricetown	NJ	39.2924	-75.0075
Mauriceville	TX	30.231	-93.8715
Maury	NC	35.4792	-77.5902
Maury	TN	35.8145	-89.2239
Mauston	WI	43.8	-90.0796
Maverick Junction	SD	43.4087	-103.3959
Maverick Mountain	MT	45.4181	-113.111
Max	ND	47.8204	-101.2911
Max	NE	40.1143	-101.4045
Max Meadows	VA	36.9789	-80.9618
Maxatawny	PA	40.5412	-75.6919
Maxbass	ND	48.7224	-101.1424
Maxeys	GA	33.7549	-83.1726
Maxton	NC	34.7365	-79.3527
Maxville	MT	46.4761	-113.2354
Maxwell	CA	39.2771	-122.1947
Maxwell	IA	41.8914	-93.3961
Maxwell	IN	39.8557	-85.7683
Maxwell	NE	41.0771	-100.5263
Maxwell	NM	36.5411	-104.543
Maxwell Colony	SD	43.1824	-97.6351
May	OK	36.6167	-99.7486
May	TX	31.9798	-98.9247
May Creek	WA	47.8555	-121.6743
Mayagüez	PR	18.2012	-67.1418
Maybee	MI	42.0102	-83.5093
Maybell	CO	40.5188	-108.0885
Maybeury	WV	37.3666	-81.358
Maybrook	NY	41.488	-74.2125
Mayer	AZ	34.4233	-112.2407
Mayer	MN	44.8889	-93.8945
Mayersville	MS	32.8964	-91.0467
Mayesville	SC	33.9849	-80.2044
Mayetta	KS	39.3386	-95.7218
Mayfair	CA	36.7693	-119.7613
Mayfield	KS	37.2631	-97.5404
Mayfield	KY	36.7375	-88.6445
Mayfield	NY	43.1019	-74.266
Mayfield	OH	41.5472	-81.4343
Mayfield	PA	41.5397	-75.5311
Mayfield	UT	39.1193	-111.708
Mayfield Colony	SD	44.6942	-97.5812
Mayfield Heights	OH	41.5173	-81.4539
Mayflower	AR	34.9662	-92.4267
Mayflower	CA	34.1159	-118.0096
Mayhill	NM	32.8902	-105.5044
Mayking	KY	37.1363	-82.7746
Mayland	TN	36.0459	-85.2069
Maynard	AR	36.4215	-90.9018
Maynard	IA	42.7733	-91.878
Maynard	MA	42.426	-71.4563
Maynard	MN	44.9056	-95.4686
Maynardville	TN	36.247	-83.8057
Mayo	FL	30.0512	-83.1769
Mayo	MD	38.9044	-76.5128
Mayo	SC	35.0857	-81.8535
Mayodan	NC	36.4226	-79.9689
Maypearl	TX	32.3112	-97.0067
Mays	IN	39.7437	-85.4288
Mays Chapel	MD	39.4425	-76.6586
Mays Landing	NJ	39.4523	-74.7075
Mays Lick	KY	38.5198	-83.8461
Maysville	AR	36.402	-94.589
Maysville	CO	38.526	-106.2194
Maysville	GA	34.2551	-83.5531
Maysville	IA	41.6495	-90.7185
Maysville	KY	38.65	-83.793
Maysville	MO	39.8856	-94.369
Maysville	NC	34.9071	-77.232
Maysville	OK	34.8647	-97.3736
Maytown	AL	33.55	-87.0
Maytown	KY	37.5335	-82.8015
Maytown	PA	40.0836	-76.5664
Mayview	MO	39.0528	-93.8333
Mayville	MI	43.3359	-83.352
Mayville	ND	47.4982	-97.3264
Mayville	NY	42.2531	-79.5019
Mayville	WI	43.4982	-88.5476
Maywood	CA	33.9885	-118.1877
Maywood	IL	41.8798	-87.8442
Maywood	NE	40.6587	-100.6222
Maywood	NJ	40.9029	-74.0635
Maywood Park	OR	45.5525	-122.5618
Mazeppa	MN	44.2737	-92.5402
Mazie	OK	36.1426	-95.3302
Mazomanie	WI	43.1724	-89.7953
Mazon	IL	41.2415	-88.4231
McAdenville	NC	35.2654	-81.0799
McAdoo	PA	40.901	-75.9924
McAlester	OK	34.9261	-95.7736
McAlisterville	PA	40.638	-77.273
McAllen	TX	26.225	-98.2461
McAllister	MT	45.4364	-111.7252
McAlmont	AR	34.7925	-92.196
McArthur	CA	41.042	-121.4052
McArthur	OH	39.2472	-82.4783
McBain	MI	44.1961	-85.2154
McBaine	MO	38.8828	-92.4565
McBee	SC	34.467	-80.2571
McBride	MI	43.3521	-85.0441
McBride	OK	33.9345	-96.6364
McCall	ID	44.9084	-116.1125
McCalla	AL	33.3031	-87.0267
McCallsburg	IA	42.1649	-93.3908
McCamey	TX	31.1325	-102.22
McCammon	ID	42.6482	-112.1894
McCarr	KY	37.6178	-82.1706
McCarthy	AK	61.454	-142.8647
McCartys	NM	35.0613	-107.6635
McCaskill	AR	33.9195	-93.6368
McCaulley	TX	32.7793	-100.2067
McCausland	IA	41.7434	-90.4459
McCaysville	GA	34.982	-84.3712
McChord AFB	WA	47.1327	-122.4919
McClave	CO	38.1315	-102.8504
McCleary	WA	47.0585	-123.2696
McClellan Park	CA	38.6629	-121.4017
McClelland	IA	41.3316	-95.6814
McClellanville	SC	33.0865	-79.4683
McClenney Tract	CA	35.822	-118.6478
McCloud	CA	41.2547	-122.1362
McClure	IL	37.3126	-89.4316
McClure	OH	41.371	-83.9414
McClure	PA	40.7078	-77.3114
McClusky	ND	47.484	-100.4425
McColl	SC	34.6665	-79.5442
McComb	MS	31.2445	-90.4716
McComb	OH	41.1067	-83.7895
McConnell	WV	37.8286	-81.9638
McConnell AFB	KS	37.6344	-97.2585
McConnells	SC	34.877	-81.2316
McConnellsburg	PA	39.932	-77.9958
McConnellstown	PA	40.4644	-78.0669
McConnelsville	OH	39.6607	-81.8405
McConnico	AZ	35.1636	-114.0897
McCook	IL	41.7983	-87.8416
McCook	NE	40.2045	-100.6216
McCool	MS	33.1989	-89.3407
McCool Junction	NE	40.7439	-97.6008
McCoole	MD	39.4534	-78.9731
McCord	OK	36.6731	-97.0359
McCord Bend	MO	36.7874	-93.5031
McCordsville	IN	39.8973	-85.9174
McCormick	SC	33.9128	-82.2876
McCoy	CO	39.9144	-106.7257
McCracken	KS	38.5821	-99.5684
McCrory	AR	35.2573	-91.1973
McCullom Lake	IL	42.3677	-88.2974
McCune	KS	37.3538	-95.0192
McCurtain	OK	35.1506	-94.9672
McCutchenville	OH	40.9938	-83.2529
McDade	TX	30.2789	-97.2524
McDermitt	NV	41.9903	-117.7208
McDermott	OH	38.8321	-83.0603
McDonald	KS	39.7847	-101.3702
McDonald	NC	34.5537	-79.1763
McDonald	OH	41.1636	-80.7233
McDonald	PA	40.3701	-80.2325
McDonald	TN	35.1088	-84.9853
McDonald Chapel	AL	33.5186	-86.9385
McDonough	GA	33.4422	-84.151
McDougal	AR	36.4365	-90.3907
McDowell	KY	37.4602	-82.728
McDowell	VA	38.3419	-79.5053
McElhattan	PA	41.1539	-77.3521
McEwen	TN	36.1098	-87.6355
McEwensville	PA	41.0723	-76.8188
McFall	MO	40.1116	-94.2223
McFarlan	NC	34.8148	-79.9766
McFarland	CA	35.6673	-119.2307
McFarland	KS	39.0547	-96.238
McFarland	WI	43.0192	-89.2834
McGaffey	NM	35.3701	-108.5165
McGaheysville	VA	38.3729	-78.7326
McGee Creek	CA	37.5727	-118.791
McGehee	AR	33.6278	-91.395
McGill	NV	39.402	-114.7775
McGovern	PA	40.2362	-80.2268
McGrath	AK	62.9389	-155.5684
McGrath	MN	46.2421	-93.2751
McGraw	NY	42.5938	-76.0975
McGregor	FL	26.5616	-81.9129
McGregor	IA	43.0283	-91.1857
McGregor	MN	46.6104	-93.2995
McGregor	ND	48.5956	-102.928
McGregor	TX	31.4197	-97.4263
McGrew	NE	41.7477	-103.4172
McGuffey	OH	40.6928	-83.7859
McGuire AFB	NJ	40.028	-74.5878
McHenry	IL	42.3362	-88.2917
McHenry	KY	37.3778	-86.9227
McHenry	ND	47.5764	-98.591
McIntire	IA	43.4359	-92.5936
McIntosh	AL	31.265	-88.0284
McIntosh	FL	29.4494	-82.2207
McIntosh	MN	47.6374	-95.887
McIntosh	NM	34.8819	-106.0559
McIntosh	SD	45.921	-101.3486
McIntyre	GA	32.8469	-83.2009
McKay	OR	45.4923	-118.6842
McKean	PA	41.9985	-80.1396
McKeansburg	PA	40.6823	-76.0196
McKee	KY	37.4302	-83.9856
McKee	NJ	39.4438	-74.6519
McKee	PA	40.3605	-78.4211
McKees Rocks	PA	40.469	-80.0633
McKeesport	PA	40.3419	-79.845
McKenna	WA	46.9347	-122.5499
McKenney	VA	36.9854	-77.7219
McKenzie	AL	31.5465	-86.726
McKenzie	TN	36.1366	-88.5071
McKinley	MN	47.5099	-92.4065
McKinley	PA	40.084	-75.1107
McKinley Heights	OH	41.1911	-80.7192
McKinleyville	CA	40.9516	-124.0774
McKinney	KY	37.4533	-84.7587
McKinney	TX	33.2011	-96.6642
McKinney Acres	TX	32.2963	-102.5298
McKinnon	WY	41.0314	-109.9383
McKittrick	CA	35.298	-119.6249
McKittrick	MO	38.7399	-91.4452
McKnightstown	PA	39.8735	-77.3302
McLain	MS	31.0956	-88.8224
McLaughlin	SD	45.8133	-100.8107
McLean	IL	40.3136	-89.1686
McLean	NE	42.3863	-97.4682
McLean	NY	42.5488	-76.2923
McLean	TX	35.2323	-100.6001
McLean	VA	38.9435	-77.1929
McLeansboro	IL	38.0903	-88.5386
McLeansville	NC	36.0976	-79.6547
McLemoresville	TN	35.9862	-88.5801
McLendon-Chisholm	TX	32.8471	-96.3912
McLeod	ND	46.3887	-97.2987
McLeod	TX	32.9455	-94.0777
McLoud	OK	35.4122	-97.1066
McLouth	KS	39.1964	-95.2086
McMechen	WV	39.9865	-80.7335
McMillin	WA	47.126	-122.2353
McMinnville	OR	45.211	-123.1918
McMinnville	TN	35.6863	-85.7812
McMullen	AL	33.1481	-88.1757
McMullin	VA	36.8187	-81.5773
McMurray	PA	40.2815	-80.0874
McNab	AR	33.6609	-93.8323
McNabb	IL	41.1771	-89.2097
McNair	VA	38.9522	-77.4136
McNary	AZ	34.0922	-109.8514
McNary	LA	30.9904	-92.5815
McNeal	AZ	31.6101	-109.6583
McNeil	AR	33.3479	-93.2084
McPherson	KS	38.3699	-97.6645
McQueeney	TX	29.6005	-98.0476
McRae	AR	35.1136	-91.8262
McRae-Helena	GA	32.0636	-82.8969
McRoberts	KY	37.2211	-82.668
McSherrystown	PA	39.8035	-77.0199
McSwain	CA	37.3145	-120.5868
McVeytown	PA	40.4986	-77.7411
McVille	ND	47.7651	-98.1754
Meacham	OR	45.5231	-118.4395
Mead	CO	40.227	-104.9883
Mead	NE	41.2244	-96.4872
Mead	OK	33.998	-96.5186
Mead	WA	47.7795	-117.3499
Mead Ranch	AZ	34.3461	-111.1428
Mead Valley	CA	33.8333	-117.2852
Meade	KS	37.2836	-100.343
Meadow	TX	33.3377	-102.2059
Meadow	UT	38.8862	-112.4071
Meadow Acres	WY	42.8594	-106.0946
Meadow Bridge	WV	37.8616	-80.8571
Meadow Glade	WA	45.7523	-122.5615
Meadow Grove	NE	42.029	-97.736
Meadow Lake	NM	34.8031	-106.5704
Meadow Lakes	AK	61.638	-149.6096
Meadow Oaks	FL	28.3498	-82.5976
Meadow Vale	KY	38.2833	-85.5725
Meadow Valley	CA	39.9323	-121.0831
Meadow View Addition	SD	43.6237	-96.7012
Meadow Vista	CA	39.0017	-121.0376
Meadow Woods	FL	28.3729	-81.3337
Meadowbrook	AL	33.3952	-86.7044
Meadowbrook	CA	33.7258	-117.2851
Meadowbrook	VA	37.4305	-77.4745
Meadowbrook Farm	KY	38.2783	-85.5743
Meadowdale	WA	47.8606	-122.3234
Meadowlakes	TX	30.5642	-98.2951
Meadowlands	MN	47.0731	-92.7313
Meadowlands	PA	40.2173	-80.23
Meadowood	PA	40.8407	-79.896
Meadows Place	TX	29.6509	-95.5869
Meadows of Dan	VA	36.7386	-80.3974
Meadowview	VA	36.7637	-81.8835
Meadowview Estates	KY	38.2231	-85.6357
Meadview	AZ	35.9532	-114.0789
Meadville	MO	39.7872	-93.2981
Meadville	MS	31.472	-90.8931
Meadville	PA	41.6479	-80.1474
Meansville	GA	33.0514	-84.3105
Mears	MI	43.6835	-86.4222
Mebane	NC	36.0817	-79.2767
Mecca	CA	33.5766	-116.0647
Mecca	IN	39.7271	-87.3317
Mechanic Falls	ME	44.1117	-70.3941
Mechanicsburg	IL	39.7972	-89.4107
Mechanicsburg	OH	40.0735	-83.556
Mechanicsburg	PA	40.2114	-77.0059
Mechanicsburg	VA	37.1533	-80.9418
Mechanicstown	NY	41.4476	-74.3921
Mechanicsville	CT	41.9506	-71.8854
Mechanicsville	IA	41.9056	-91.2533
Mechanicsville	MD	38.4274	-76.7466
Mechanicsville	PA	40.6908	-76.1807
Mechanicsville	VA	37.6299	-77.3548
Mechanicville	NY	42.9041	-73.6889
Meckling	SD	42.8401	-97.0672
Mecosta	MI	43.6181	-85.23
Medanales	NM	36.1765	-106.1777
Medaryville	IN	41.0804	-86.8905
Medfield	MA	42.187	-71.3004
Medford	MA	42.4238	-71.1092
Medford	MN	44.1685	-93.2473
Medford	NY	40.822	-72.9859
Medford	OK	36.8018	-97.7371
Medford	OR	42.3369	-122.8518
Medford	WI	45.1356	-90.3425
Medford Lakes	NJ	39.8536	-74.8117
Media	IL	40.7694	-90.8327
Media	PA	39.92	-75.3883
Mediapolis	IA	41.0079	-91.1637
Medical Lake	WA	47.571	-117.6894
Medicine Bow	WY	41.8995	-106.2019
Medicine Lake	MN	44.9958	-93.4181
Medicine Lake	MT	48.5022	-104.5017
Medicine Lodge	KS	37.2851	-98.5812
Medicine Park	OK	34.732	-98.489
Medill	MO	40.4304	-91.7704
Medina	MN	45.0345	-93.5756
Medina	ND	46.8938	-99.2999
Medina	NY	43.2197	-78.3879
Medina	OH	41.1346	-81.8695
Medina	TN	35.817	-88.7905
Medina	TX	26.9351	-99.2644
Medina	WA	47.6265	-122.2429
Medley	FL	25.8649	-80.3576
Medon	TN	35.4521	-88.8627
Medora	IL	39.1765	-90.1414
Medora	IN	38.8246	-86.1711
Medora	ND	46.9113	-103.5265
Medulla	FL	27.9585	-81.9812
Medway	OH	39.8837	-84.0136
Meeker	CO	40.05	-107.8946
Meeker	OK	35.4893	-96.8976
Meeteetse	WY	44.157	-108.8534
Megargel	AL	31.3781	-87.4306
Megargel	TX	33.4534	-98.9294
Meggett	SC	32.6897	-80.2576
Mehama	OR	44.7912	-122.6284
Mehan	OK	36.0458	-96.9401
Mehlville	MO	38.5023	-90.3144
Mehoopany	PA	41.567	-76.0622
Meigs	GA	31.0718	-84.0927
Meiners Oaks	CA	34.4553	-119.2702
Meire Grove	MN	45.6264	-94.8694
Mekoryuk	AK	60.3703	-166.2677
Melba	ID	43.3736	-116.5319
Melbeta	NE	41.7814	-103.5176
Melbourne	AR	36.064	-91.8815
Melbourne	FL	28.1104	-80.6627
Melbourne	IA	41.9416	-93.1023
Melbourne	KY	39.0319	-84.3707
Melbourne Beach	FL	28.0669	-80.5596
Melcher-Dallas	IA	41.227	-93.2416
Melfa	VA	37.649	-75.7407
Melia	NE	41.0972	-96.2764
Melissa	TX	33.2885	-96.5576
Mellen	WI	46.324	-90.6605
Mellette	SD	45.1544	-98.4984
Mellott	IN	40.1641	-87.1488
Mellwood	AR	34.2155	-90.9447
Melmore	OH	41.0262	-83.105
Melody Hill	IN	38.0245	-87.5135
Melrose	IA	40.9791	-93.0508
Melrose	MA	42.4557	-71.059
Melrose	MN	45.677	-94.8148
Melrose	NM	34.4295	-103.6294
Melrose	OH	41.0887	-84.42
Melrose	OR	43.2529	-123.4575
Melrose	WI	44.1312	-90.9969
Melrose Park	IL	41.903	-87.8636
Melrose Park	NY	42.9056	-76.5141
Melrose Park	PA	40.0639	-75.1275
Melstone	MT	46.5987	-107.8683
Melvern	KS	38.5073	-95.6378
Melville	LA	30.692	-91.7505
Melville	NY	40.7824	-73.4088
Melville	RI	41.5595	-71.3019
Melvin	IA	43.2865	-95.6086
Melvin	IL	40.571	-88.247
Melvin	MI	43.1864	-82.8617
Melvin	NH	43.6909	-71.3079
Melvin	TX	31.1992	-99.5813
Melvina	WI	43.8024	-90.7815
Melvindale	MI	42.2786	-83.1823
Melwood	MD	38.8019	-76.8416
Memphis	AL	33.137	-88.3059
Memphis	FL	27.545	-82.5559
Memphis	IN	38.4948	-85.767
Memphis	MI	42.8952	-82.7683
Memphis	MO	40.4608	-92.1699
Memphis	NE	41.0946	-96.4331
Memphis	TN	35.109	-89.9675
Memphis	TX	34.7267	-100.5417
Mena	AR	34.5808	-94.2371
Menahga	MN	46.7537	-95.1029
Menan	ID	43.7218	-111.9924
Menands	NY	42.6912	-73.7262
Menard	TX	30.9184	-99.7837
Menasha	WI	44.2123	-88.4274
Mendeltna	AK	62.1461	-146.758
Mendenhall	MS	31.9607	-89.8695
Mendes	GA	31.9947	-81.9704
Mendham	NJ	40.7673	-74.5978
Mendocino	CA	39.3125	-123.7924
Mendon	IL	40.0892	-91.2858
Mendon	MI	42.0085	-85.454
Mendon	MO	39.5906	-93.1339
Mendon	OH	40.6727	-84.5179
Mendon	UT	41.7115	-111.9775
Mendota	CA	36.7576	-120.3805
Mendota	IL	41.5567	-89.1005
Mendota	MN	44.8875	-93.1617
Mendota	VA	36.7111	-82.3057
Mendota Heights	MN	44.8789	-93.1339
Menifee	AR	35.1497	-92.5504
Menifee	CA	33.6899	-117.1844
Menlo	GA	34.4835	-85.4776
Menlo	IA	41.5221	-94.4038
Menlo	KS	39.3561	-100.7242
Menlo Park	CA	37.4797	-122.1481
Menlo Park Terrace	NJ	40.5534	-74.3243
Menno	SD	43.2385	-97.5774
Meno	OK	36.3882	-98.1779
Menoken	ND	46.8144	-100.5305
Menominee	IL	42.4747	-90.5429
Menominee	MI	45.1221	-87.6236
Menomonee Falls	WI	43.1594	-88.1215
Menomonie	WI	44.8892	-91.9096
Mentasta Lake	AK	63.0117	-143.5615
Mentone	AL	34.5632	-85.5897
Mentone	CA	34.0606	-117.115
Mentone	IN	41.1738	-86.0384
Mentone	TX	31.7074	-103.5989
Mentor	KS	38.7407	-97.5979
Mentor	KY	38.8908	-84.2482
Mentor	MN	47.6967	-96.144
Mentor	OH	41.6902	-81.3359
Mentor-on-the-Lake	OH	41.7151	-81.3635
Mequon	WI	43.2114	-88.0142
Mer Rouge	LA	32.7769	-91.7944
Meraux	LA	29.9275	-89.9192
Merced	CA	37.3057	-120.4779
Mercedes	TX	26.1538	-97.9129
Mercer	MO	40.5106	-93.5299
Mercer	ND	47.4906	-100.7111
Mercer	PA	41.2265	-80.2363
Mercer	TN	35.4745	-89.0394
Mercer	WI	46.1613	-90.0418
Mercer Island	WA	47.564	-122.2312
Mercersburg	PA	39.8319	-77.9029
Mercersville	MD	39.4992	-77.7658
Mercerville	NJ	40.2358	-74.6923
Merchantville	NJ	39.9502	-75.0503
Meredith	NH	43.6527	-71.4965
Meredosia	IL	39.8315	-90.5572
Meriden	CT	41.5368	-72.7945
Meriden	IA	42.7945	-95.6341
Meriden	KS	39.1895	-95.5681
Meridian	CA	39.1404	-121.9079
Meridian	CO	39.5457	-104.8533
Meridian	ID	43.6115	-116.4007
Meridian	MS	32.3842	-88.6894
Meridian	NY	43.163	-76.5382
Meridian	OK	35.8442	-97.2456
Meridian	PA	40.8526	-79.9549
Meridian	TX	31.9266	-97.6491
Meridian Hills	IN	39.8874	-86.1567
Meridian Station	MS	32.5486	-88.6074
Meridianville	AL	34.8749	-86.5806
Merigold	MS	33.8391	-90.7264
Merino	CO	40.4837	-103.3537
Merion Station	PA	40.0036	-75.2501
Merkel	TX	32.4697	-100.0111
Merlin	OR	42.5199	-123.4323
Mermentau	LA	30.188	-92.5838
Merna	NE	41.4852	-99.7611
Merom	IN	39.056	-87.5672
Merriam	IN	41.2869	-85.4332
Merriam	KS	39.0176	-94.694
Merriam Woods	MO	36.7215	-93.1729
Merrick	NY	40.6532	-73.552
Merrifield	MN	46.4674	-94.1746
Merrifield	VA	38.872	-77.2397
Merrill	IA	42.7205	-96.2519
Merrill	MI	43.4091	-84.3345
Merrill	OR	42.026	-121.6008
Merrill	WI	45.1806	-89.7003
Merrillan	WI	44.4506	-90.8345
Merrillville	IN	41.4727	-87.3181
Merrimac	VA	37.1949	-80.422
Merrimac	WI	43.3756	-89.6269
Merriman	NE	42.923	-101.6997
Merrionette Park	IL	41.6811	-87.7012
Merritt	IL	39.7149	-90.4157
Merritt Island	FL	28.3092	-80.676
Merritt Park	NY	41.5385	-73.8724
Merrydale	LA	30.4998	-91.1081
Merryville	LA	30.756	-93.5256
Mershon	GA	31.4633	-82.2528
Mertarvik	AK	60.811	-164.4991
Mertens	TX	32.059	-96.8942
Merton	WI	43.1437	-88.3123
Mertzon	TX	31.262	-100.8208
Mertztown	PA	40.5017	-75.6646
Merwin	MO	38.4041	-94.5908
Mesa	AZ	33.4006	-111.7165
Mesa	CA	37.4168	-118.5391
Mesa	WA	46.5735	-119.0013
Mesa Verde	CA	33.5957	-114.7316
Mesa Vista	CA	38.8103	-119.8033
Mesa del Caballo	AZ	34.2859	-111.2952
Mescal	AZ	31.9674	-110.4366
Mescalero	NM	33.1346	-105.7999
Meservey	IA	42.9156	-93.4733
Meshoppen	PA	41.6093	-76.0418
Mesic	NC	35.2042	-76.6458
Mesick	MI	44.4041	-85.7173
Mesilla	NM	32.2693	-106.8091
Mesita	NM	35.0058	-107.3163
Mesquite	NM	32.167	-106.6885
Mesquite	NV	36.8111	-114.1257
Mesquite	TX	32.7595	-96.5842
Mesquite Creek	AZ	34.9607	-114.5714
Messiah College	PA	40.1574	-76.9821
Meta	MO	38.3123	-92.1656
Metairie	LA	29.9978	-90.1778
Metaline	WA	48.8523	-117.387
Metaline Falls	WA	48.8613	-117.3719
Metamora	IL	40.795	-89.3684
Metamora	IN	39.4485	-85.1372
Metamora	MI	42.9455	-83.293
Metamora	OH	41.7115	-83.905
Metcalf	IL	39.8004	-87.8078
Metcalfe	MS	33.4506	-91.0018
Methow	WA	48.1311	-120.0052
Methuen	MA	42.7426	-71.1787
Metlakatla	AK	55.1147	-131.5557
Metolius	OR	44.5875	-121.176
Metompkin	VA	37.7671	-75.6054
Metropolis	IL	37.1496	-88.6874
Mettawa	IL	42.2434	-87.9214
Metter	GA	32.3945	-82.0624
Mettler	CA	35.0636	-118.973
Metuchen	NJ	40.5424	-74.3628
Metz	IN	41.6164	-84.8375
Metz	MO	37.9968	-94.4425
Metzger	OR	45.4493	-122.7621
Mexia	TX	31.6807	-96.4832
Mexican Colony	CA	35.4689	-119.2687
Mexican Hat	UT	37.1743	-109.8836
Mexico	IN	40.8142	-86.1104
Mexico	ME	44.5569	-70.5337
Mexico	MO	39.1622	-91.8728
Mexico	NY	43.4652	-76.2326
Mexico	PA	40.5416	-77.3583
Mexico Beach	FL	29.9477	-85.4161
Meyer	IA	43.4618	-92.7011
Meyer	IL	40.1482	-91.5036
Meyers	CA	38.8348	-120.0186
Meyers Lake	OH	40.8144	-81.4216
Meyersdale	PA	39.8133	-79.0277
Mi Ranchito Estate	TX	26.3878	-98.8733
Mi-Wuk	CA	38.0577	-120.1767
Miami	AZ	33.3951	-110.8724
Miami	FL	25.7752	-80.2086
Miami	IN	40.6143	-86.1066
Miami	MO	39.3225	-93.2259
Miami	OK	36.8877	-94.8709
Miami	TX	35.6923	-100.6416
Miami Beach	FL	25.8106	-80.1489
Miami Gardens	FL	25.9489	-80.2436
Miami Heights	OH	39.1676	-84.7151
Miami Lakes	FL	25.9127	-80.3204
Miami Shores	FL	25.867	-80.1783
Miami Springs	FL	25.8202	-80.2889
Miamisburg	OH	39.6309	-84.2707
Miamitown	OH	39.2139	-84.7133
Miamiville	OH	39.2121	-84.3003
Micanopy	FL	29.5064	-82.2805
Micco	FL	27.8564	-80.5113
Miccosukee	FL	30.5931	-84.0468
Michiana	MI	41.7637	-86.8111
Michiana Shores	IN	41.7564	-86.8182
Michie	TN	35.0604	-88.4257
Michigamme	MI	46.5307	-88.0262
Michigan	IN	41.7088	-86.8669
Michigan	ND	48.0244	-98.1201
Michigan Center	MI	42.2281	-84.3226
Michigantown	IN	40.328	-86.3916
Mickleton	NJ	39.791	-75.2462
Micro	NC	35.5624	-78.2035
Middle	WI	44.9265	-88.7178
Middle Amana	IA	41.7948	-91.9015
Middle Frisco	NM	33.6951	-108.7645
Middle Grove	MO	39.3973	-92.2757
Middle Island	NY	40.8925	-72.9512
Middle Mesa	NM	36.98	-107.5073
Middle Point	OH	40.856	-84.4468
Middle River	MD	39.3395	-76.4287
Middle River	MN	48.4348	-96.1617
Middle Valley	TN	35.1907	-85.1975
Middleberg	OK	35.1066	-97.7342
Middleborough Center	MA	41.8942	-70.9257
Middlebourne	WV	39.4949	-80.9106
Middlebranch	OH	40.8968	-81.3322
Middlebrook	VA	38.0669	-79.234
Middleburg	FL	30.0502	-81.9011
Middleburg	MD	39.7177	-77.7239
Middleburg	NC	36.3989	-78.3234
Middleburg	PA	40.7895	-77.0449
Middleburg	VA	38.9703	-77.7406
Middleburg Heights	OH	41.3699	-81.8135
Middleburgh	NY	42.598	-74.3298
Middlebury	IN	41.6706	-85.7087
Middlebury	VT	44.0079	-73.1576
Middlebush	NJ	40.502	-74.5354
Middlefield	OH	41.4605	-81.0712
Middleport	NY	43.2117	-78.4757
Middleport	OH	38.9937	-82.0652
Middleport	PA	40.7278	-76.0868
Middlesborough	KY	36.6135	-83.7225
Middlesex	NC	35.7894	-78.2048
Middlesex	NJ	40.5746	-74.4983
Middleton	ID	43.7116	-116.615
Middleton	TN	35.0693	-88.8942
Middleton	WI	43.107	-89.5063
Middletown	CA	38.7519	-122.6221
Middletown	CT	41.5486	-72.6568
Middletown	DE	39.4434	-75.7175
Middletown	IA	40.8279	-91.2622
Middletown	IL	40.0993	-89.5904
Middletown	IN	40.0594	-85.5428
Middletown	KY	38.2421	-85.5207
Middletown	MD	39.4413	-77.5352
Middletown	MI	42.9867	-84.143
Middletown	MO	39.1287	-91.4138
Middletown	NY	41.4449	-74.4236
Middletown	OH	39.503	-84.3649
Middletown	PA	40.644	-75.3246
Middletown	VA	39.0291	-78.2778
Middletown Springs	VT	43.4866	-73.123
Middleville	MI	42.7153	-85.4686
Middleville	NY	43.1389	-74.9702
Middleway	WV	39.3035	-77.9806
Midfield	AL	33.4553	-86.9224
Midfield	TX	28.9403	-96.2134
Midland	AL	31.3157	-85.4937
Midland	AR	35.0924	-94.353
Midland	CO	38.8463	-105.1521
Midland	IN	39.118	-87.19
Midland	LA	30.1805	-92.5015
Midland	MD	39.5896	-78.9487
Midland	MI	43.6248	-84.232
Midland	NC	35.2492	-80.5301
Midland	OH	39.3069	-83.9108
Midland	PA	40.6344	-80.458
Midland	SD	44.0711	-101.1554
Midland	TX	32.0246	-102.1135
Midland	VA	38.5985	-77.719
Midland	WA	47.1734	-122.412
Midland Park	NJ	40.9958	-74.1413
Midlothian	IL	41.6254	-87.7242
Midlothian	MD	39.6319	-78.9515
Midlothian	TX	32.4694	-96.9907
Midlothian	VA	37.4844	-77.6496
Midpines	CA	37.5534	-119.9288
Midtown	TN	35.8803	-84.5748
Midvale	ID	44.4623	-116.7407
Midvale	OH	40.436	-81.3703
Midvale	UT	40.6147	-111.8928
Midville	GA	32.8213	-82.2353
Midway	AL	32.0764	-85.5244
Midway	AR	36.3922	-92.4755
Midway	CA	33.7451	-117.9848
Midway	FL	30.4051	-87.0096
Midway	GA	31.801	-81.4167
Midway	KY	38.1465	-84.6861
Midway	LA	31.6756	-92.1466
Midway	MN	47.3159	-95.7794
Midway	NC	35.9751	-80.2204
Midway	NM	33.2973	-104.4512
Midway	OH	39.7332	-83.4766
Midway	PA	40.3687	-80.2912
Midway	TX	31.0251	-95.7565
Midway	UT	40.5202	-111.4755
Midway Colony	MT	48.067	-111.9935
Midway North	TX	26.1872	-98.0189
Midway South	TX	26.1568	-98.0214
Midwest	OK	35.4588	-97.3746
Midwest	WY	43.4108	-106.2773
Mier	IN	40.5748	-85.8232
Miesville	MN	44.599	-92.8196
Mifflin	OH	40.7735	-82.3639
Mifflin	PA	40.5686	-77.4045
Mifflinburg	PA	40.9196	-77.0474
Mifflintown	PA	40.5712	-77.3951
Mifflinville	PA	41.0307	-76.3028
Mignon	AL	33.1866	-86.2569
Miguel Barrera	TX	26.412	-98.9216
Mikes	TX	26.3147	-98.6336
Mila Doce	TX	26.2224	-97.9599
Milaca	MN	45.7567	-93.6513
Milam	TX	31.449	-93.786
Milan	GA	32.0192	-83.0623
Milan	IL	41.4355	-90.5627
Milan	IN	39.1252	-85.1201
Milan	KS	37.2575	-97.674
Milan	MI	42.0813	-83.6848
Milan	MN	45.1126	-95.9118
Milan	MO	40.2032	-93.124
Milan	NM	35.1968	-107.8924
Milan	OH	41.2888	-82.6019
Milan	TN	35.912	-88.754
Milano	TX	30.7053	-96.8527
Milbank	SD	45.2194	-96.6337
Milbridge	ME	44.5292	-67.8949
Milburn	OK	34.2387	-96.5524
Mildred	KS	38.0242	-95.1723
Mildred	PA	41.476	-76.3802
Mildred	TX	32.0463	-96.3249
Miles	IA	42.0481	-90.3133
Miles	MT	46.4058	-105.8389
Miles	TX	31.6006	-100.1853
Milesburg	PA	40.9424	-77.7917
Milfay	OK	35.751	-96.5592
Milford	CA	40.1495	-120.3702
Milford	CT	41.2236	-73.0646
Milford	DE	38.9098	-75.4223
Milford	IA	43.3417	-95.1457
Milford	IL	40.6278	-87.6961
Milford	IN	41.4175	-85.8436
Milford	KS	39.1729	-96.9104
Milford	MA	42.1507	-71.5178
Milford	ME	44.9574	-68.6309
Milford	MI	42.5885	-83.6016
Milford	MO	37.5863	-94.1582
Milford	NE	40.7726	-97.0541
Milford	NH	42.8316	-71.6787
Milford	NJ	40.5735	-75.0897
Milford	NY	42.5905	-74.9469
Milford	OH	39.1652	-84.2848
Milford	PA	41.3237	-74.801
Milford	TX	32.1215	-96.95
Milford	UT	38.3945	-113.0123
Milford Center	OH	40.1793	-83.4385
Milford Colony	MT	47.3298	-112.2116
Milford Mill	MD	39.348	-76.7694
Milford Square	PA	40.4332	-75.405
Mililani	HI	21.4465	-158.0146
Mililani Mauka	HI	21.4756	-157.9948
Mill	OR	44.752	-122.477
Mill	PA	41.8775	-79.9726
Mill Bay	AK	57.8155	-152.3675
Mill Creek	IL	37.3409	-89.2531
Mill Creek	OK	34.4026	-96.8252
Mill Creek	PA	40.437	-77.931
Mill Creek	WA	47.8652	-122.2106
Mill Creek	WV	38.7319	-79.9725
Mill Creek East	WA	47.8361	-122.1877
Mill Hall	PA	41.1052	-77.4885
Mill Neck	NY	40.8821	-73.559
Mill Plain	CT	41.1547	-73.2683
Mill Run	PA	40.5055	-78.4331
Mill Shoals	IL	38.2495	-88.3457
Mill Spring	MO	37.0651	-90.6779
Mill Valley	CA	37.9081	-122.5423
Milladore	WI	44.6056	-89.8552
Millard	MO	40.1075	-92.546
Millboro	VA	37.9785	-79.6022
Millbourne	PA	39.9637	-75.2526
Millbrae	CA	37.599	-122.402
Millbrook	AL	32.5015	-86.3739
Millbrook	IL	41.6071	-88.5454
Millbrook	NY	41.7849	-73.6921
Millbrook Colony	SD	43.6681	-97.871
Millburg	MI	42.1268	-86.3447
Millbury	OH	41.5647	-83.4255
Millcreek	UT	40.689	-111.8296
Milledgeville	GA	33.0879	-83.2406
Milledgeville	IL	41.9637	-89.7747
Milledgeville	OH	39.5934	-83.5878
Milledgeville	TN	35.3776	-88.3661
Millen	GA	32.8069	-81.942
Miller	IA	43.1864	-93.6076
Miller	MO	37.2151	-93.841
Miller	NE	40.9276	-99.3901
Miller	OH	38.5329	-82.3064
Miller	SD	44.52	-98.9862
Miller Colony	MT	47.9257	-112.2917
Miller Place	NY	40.9431	-72.9933
Miller's Cove	TX	33.1553	-95.1152
Millerdale Colony	SD	44.3974	-99.1103
Millers Creek	NC	36.1909	-81.2356
Millers Falls	MA	42.5792	-72.4922
Millers Lake	MI	43.1845	-83.3262
Millersburg	IA	41.5733	-92.1594
Millersburg	IL	41.2403	-90.8186
Millersburg	IN	41.5277	-85.6964
Millersburg	KY	38.3052	-84.1432
Millersburg	MI	45.3341	-84.0607
Millersburg	OH	40.5534	-81.9168
Millersburg	OR	44.6789	-123.0725
Millersburg	PA	40.5432	-76.9529
Millersport	OH	39.8964	-82.542
Millerstown	PA	40.5557	-77.1515
Millersville	MO	37.4294	-89.7907
Millersville	PA	40.0053	-76.3518
Millersville	TN	36.3968	-86.7111
Millerton	CA	36.9769	-119.6658
Millerton	IA	40.8499	-93.3066
Millerton	NY	41.9555	-73.5131
Millerton	OK	33.9849	-95.023
Millerton	PA	41.9868	-76.9397
Millerville	AL	33.1915	-85.9298
Millerville	MN	46.0691	-95.557
Millfield	OH	39.4358	-82.0958
Millgrove	IN	40.4049	-85.2772
Millheim	PA	40.8936	-77.4765
Millhousen	IN	39.212	-85.4342
Milligan	NE	40.5	-97.3884
Milliken	CO	40.3105	-104.8584
Millingport	NC	35.3764	-80.3113
Millington	IL	41.5605	-88.6041
Millington	MD	39.2616	-75.8426
Millington	MI	43.2728	-83.5238
Millington	NJ	40.675	-74.5148
Millington	TN	35.3337	-89.8995
Millinocket	ME	45.6592	-68.6981
Millis-Clicquot	MA	42.1668	-71.3492
Millport	AL	33.5559	-88.0824
Millport	NY	42.2681	-76.8362
Millry	AL	31.6212	-88.328
Mills	WY	42.8499	-106.3908
Mills River	NC	35.3813	-82.5889
Millsap	TX	32.7499	-98.0115
Millsboro	DE	38.5887	-75.3096
Millsboro	PA	39.9901	-80.0022
Millstadt	IL	38.4575	-90.0859
Millston	WI	44.1893	-90.6457
Millstone	KY	37.1634	-82.7497
Millstone	NJ	40.4999	-74.5955
Milltown	IN	38.3421	-86.2754
Milltown	NJ	40.4502	-74.4348
Milltown	SD	43.4248	-97.8109
Milltown	WI	45.5211	-92.4985
Millvale	PA	40.4817	-79.9738
Millville	CA	40.5596	-122.1756
Millville	DE	38.537	-75.1294
Millville	IN	39.9272	-85.2528
Millville	MN	44.2443	-92.2967
Millville	NJ	39.3901	-75.0548
Millville	OH	39.3924	-84.6529
Millville	PA	41.121	-76.5256
Millville	UT	41.6852	-111.8212
Millwood	GA	31.2654	-82.6572
Millwood	NY	41.2028	-73.793
Millwood	PA	40.3504	-79.2853
Millwood	WA	47.6856	-117.2801
Milmay	NJ	39.439	-74.8683
Milner	GA	33.1161	-84.1877
Milnor	ND	46.2607	-97.4552
Milo	IA	41.2893	-93.4404
Milo	ME	45.2483	-68.9506
Milo	MO	37.7554	-94.3051
Milpitas	CA	37.4331	-121.8909
Milroy	IN	39.4981	-85.4676
Milroy	MN	44.4177	-95.5536
Milroy	PA	40.7194	-77.59
Milstead	GA	33.6879	-83.9907
Milton	DE	38.7751	-75.3099
Milton	FL	30.6294	-87.0526
Milton	GA	34.1443	-84.3142
Milton	IA	40.6715	-92.162
Milton	IL	39.5646	-90.6499
Milton	IN	39.7865	-85.1562
Milton	KS	37.4432	-97.7694
Milton	KY	38.7223	-85.3803
Milton	LA	30.1139	-92.0691
Milton	MA	42.2416	-71.0824
Milton	NC	36.5377	-79.2079
Milton	ND	48.626	-98.046
Milton	NH	43.403	-70.9924
Milton	NY	41.6562	-73.9696
Milton	PA	41.0021	-76.8523
Milton	VT	44.6304	-73.1224
Milton	WA	47.252	-122.3173
Milton	WI	42.7747	-88.94
Milton	WV	38.438	-82.146
Milton Center	OH	41.3007	-83.8297
Milton Mills	NH	43.5065	-70.9668
Milton-Freewater	OR	45.934	-118.391
Miltona	MN	46.0463	-95.2932
Miltonsburg	OH	39.8313	-81.1648
Miltonvale	KS	39.3496	-97.4523
Milwaukee	NC	36.4025	-77.2312
Milwaukee	WI	43.0633	-87.9667
Milwaukie	OR	45.4448	-122.6208
Mimbres	NM	32.8392	-107.9602
Mims	FL	28.6913	-80.844
Mina	NV	38.3902	-118.1112
Mina	SD	45.4545	-98.7392
Minatare	NE	41.8116	-103.5009
Minburn	IA	41.7576	-94.0285
Minco	OK	35.3156	-97.9514
Minden	IA	41.4694	-95.5432
Minden	LA	32.6191	-93.2728
Minden	MI	43.6747	-82.7728
Minden	NE	40.4982	-98.967
Minden	NV	38.9646	-119.7666
Mindenmines	MO	37.4786	-94.579
Mindoro	WI	44.0201	-91.1019
Mine La Motte	MO	37.6142	-90.2965
Mineola	IA	41.1414	-95.6948
Mineola	NY	40.747	-73.6394
Mineola	TX	32.6529	-95.4803
Miner	MO	36.9069	-89.5359
Mineral	CA	40.4027	-121.5508
Mineral	IL	41.3822	-89.8363
Mineral	OH	40.6027	-81.3615
Mineral	VA	38.0076	-77.9062
Mineral	WA	46.7193	-122.186
Mineral Bluff	GA	34.9142	-84.2776
Mineral Point	MO	37.9456	-90.7246
Mineral Point	WI	42.8632	-90.1814
Mineral Ridge	OH	41.1379	-80.7604
Mineral Springs	AR	33.8777	-93.9214
Mineral Springs	IN	39.1322	-85.8609
Mineral Springs	NC	34.9442	-80.6864
Mineral Springs	PA	40.996	-78.3689
Mineral Wells	TX	32.8235	-98.0788
Mineralwells	WV	39.1812	-81.5136
Minersville	PA	40.6908	-76.2594
Minersville	UT	38.248	-112.979
Minerva	OH	40.7306	-81.1022
Minerva Park	OH	40.0762	-82.9431
Minetto	NY	43.402	-76.481
Mineville	NY	44.0929	-73.5214
Minford	OH	38.8615	-82.8489
Mingo	IA	41.7662	-93.2825
Mingo Junction	OH	40.3253	-80.6194
Mingoville	PA	40.937	-77.6596
Mingus	TX	32.5363	-98.4249
Minidoka	ID	42.754	-113.49
Minier	IL	40.4337	-89.3139
Minkler	CA	36.7276	-119.4588
Minneapolis	KS	39.1243	-97.6997
Minneapolis	MN	44.9633	-93.2683
Minnehaha	WA	45.6565	-122.6179
Minneiska	MN	44.1973	-91.8807
Minneola	FL	28.6023	-81.7295
Minneola	KS	37.442	-100.0131
Minneota	MN	44.5625	-95.9827
Minnesota	MN	44.0923	-91.75
Minnesota Lake	MN	43.8419	-93.829
Minnesott Beach	NC	34.9865	-76.8241
Minnetonka	MN	44.9326	-93.4567
Minnetonka Beach	MN	44.9396	-93.5871
Minnetrista	MN	44.9386	-93.7124
Minnewaukan	ND	48.0717	-99.2538
Minoa	NY	43.0742	-76.0083
Minocqua	WI	45.8792	-89.7036
Minong	WI	46.099	-91.8259
Minonk	IL	40.9104	-89.0382
Minooka	IL	41.4476	-88.2842
Minor	AL	33.539	-86.9401
Minor Hill	TN	35.0566	-87.1607
Minorca	LA	31.573	-91.4907
Minot	ND	48.2361	-101.2775
Minot AFB	ND	48.419	-101.3365
Minster	OH	40.3948	-84.3789
Mint Hill	NC	35.1785	-80.6557
Minto	AK	65.0896	-149.5902
Minto	ND	48.2924	-97.373
Minturn	AR	35.9764	-91.0272
Minturn	CO	39.5357	-106.3818
Mio	MI	44.6623	-84.146
Mira Monte	CA	34.4311	-119.2872
Miracle Valley	AZ	31.3829	-110.1485
Miramar	FL	25.9725	-80.3386
Miramar Beach	FL	30.3849	-86.3436
Miramiguoa Park	MO	38.239	-91.0687
Miranda	CA	40.2287	-123.8176
Miranda	PR	18.3871	-66.3726
Mirando	TX	27.4401	-99.0006
Mirrormont	WA	47.4602	-121.9902
Misenheimer	NC	35.477	-80.286
Misericordia University	PA	41.346	-75.971
Mishawaka	IN	41.6766	-86.1654
Mishicot	WI	44.2285	-87.6398
Misquamicut	RI	41.3201	-71.8271
Mission	KS	39.0268	-94.657
Mission	OR	45.6586	-118.6655
Mission	SD	43.3063	-100.6609
Mission	TX	26.2041	-98.3252
Mission	WI	44.3454	-90.7631
Mission Bend	TX	29.6937	-95.6663
Mission Canyon	CA	34.4563	-119.717
Mission Hill	SD	42.9208	-97.2791
Mission Hills	CA	34.6888	-120.4398
Mission Hills	KS	39.014	-94.6176
Mission Viejo	CA	33.6093	-117.6565
Mission Woods	KS	39.0342	-94.6106
Mississippi State	MS	33.451	-88.7918
Mississippi Valley State University	MS	33.5173	-90.3444
Missoula	MT	46.8744	-114.0261
Missouri	MO	39.2383	-94.3027
Missouri	TX	29.5629	-95.536
Missouri Valley	IA	41.5593	-95.9026
Miston	TN	36.1604	-89.494
Mitchell	GA	33.2217	-82.7012
Mitchell	IA	43.3202	-92.8711
Mitchell	IL	38.7631	-90.0816
Mitchell	IN	38.7371	-86.4752
Mitchell	NE	41.9427	-103.8098
Mitchell	OR	44.5737	-120.1529
Mitchell	SD	43.7271	-98.0422
Mitchell Heights	WV	37.9087	-81.9866
Mitchellville	AR	33.9053	-91.4984
Mitchellville	IA	41.6672	-93.3659
Mitchellville	MD	38.9364	-76.8082
Mitchellville	TN	36.6343	-86.54
Mitiwanga	OH	41.3809	-82.4628
Mize	MS	31.8664	-89.5542
Mizpah	MN	47.9209	-94.2132
Mizpah	NJ	39.4819	-74.8383
Moab	UT	38.5701	-109.5478
Moapa	NV	36.6925	-114.6356
Moapa Valley	NV	36.604	-114.4493
Mobeetie	TX	35.5337	-100.4413
Moberly	MO	39.4181	-92.4365
Mobile	AL	30.6684	-88.1002
Mobile	TX	32.9228	-96.4111
Mobridge	SD	45.541	-100.4349
Moca	PR	18.3942	-67.1138
Mocanaqua	PA	41.1386	-76.1331
Moccasin	AZ	36.9098	-112.7545
Moccasin	MT	47.0527	-109.9086
Mockingbird Valley	KY	38.2704	-85.6793
Mocksville	NC	35.8997	-80.5611
Moclips	WA	47.2294	-124.1985
Modale	IA	41.6182	-96.0121
Modena	PA	39.9639	-75.8051
Modena	UT	37.7947	-113.9275
Modest	VA	37.8169	-75.5611
Modesto	CA	37.6375	-121.003
Modesto	IL	39.4789	-89.9803
Modjeska	CA	33.7091	-117.6297
Modoc	IN	40.0455	-85.1262
Modoc	SC	33.7215	-82.2174
Moenkopi	AZ	36.1125	-111.2212
Moffat	CO	38.0057	-105.9101
Moffett	OK	35.4047	-94.4557
Mogadore	OH	41.0525	-81.4073
Mogollon	NM	33.4069	-108.7996
Mogul	NV	39.5162	-119.923
Mohall	ND	48.766	-101.5164
Mohave Valley	AZ	34.9024	-114.5714
Mohawk	MI	47.3102	-88.3447
Mohawk	NY	43.0094	-75.0071
Mohawk Vista	CA	39.8048	-120.5883
Mohnton	PA	40.2875	-75.9869
Mohrsville	PA	40.4754	-75.9799
Mojave	CA	35.015	-118.1902
Mojave Ranch Estates	AZ	34.9449	-114.5906
Mokane	MO	38.6744	-91.8724
Mokelumne Hill	CA	38.3085	-120.7056
Mokena	IL	41.5299	-87.8777
Mokuleia	HI	21.5794	-158.1718
Molalla	OR	45.1493	-122.5849
Mole Lake	WI	45.4861	-88.9756
Molena	GA	33.0141	-84.5071
Moline	IL	41.4823	-90.4934
Moline	KS	37.3636	-96.3024
Moline Acres	MO	38.7456	-90.243
Molino	FL	30.7028	-87.3207
Momence	IL	41.1636	-87.6635
Momeyer	NC	35.96	-78.0481
Mona	IA	43.486	-92.9534
Mona	UT	39.8118	-111.8415
Monaca	PA	40.6834	-80.2734
Monahans	TX	31.6557	-103.0837
Monango	ND	46.1734	-98.5952
Monarch	MT	47.1003	-110.8448
Monarch Mill	SC	34.7161	-81.5848
Monaville	WV	37.8146	-81.9893
Moncks Corner	SC	33.1998	-79.9866
Moncure	NC	35.6258	-79.0747
Mondamin	IA	41.71	-96.0215
Mondovi	WI	44.5703	-91.6669
Monee	IL	41.4181	-87.7501
Monessen	PA	40.152	-79.883
Moneta	VA	37.1882	-79.6134
Monett	MO	36.9215	-93.9271
Monetta	SC	33.85	-81.6099
Monette	AR	35.8932	-90.3441
Money Island	NJ	39.2876	-75.2351
Monfort Heights	OH	39.1821	-84.6066
Mongaup Valley	NY	41.6803	-74.7799
Mongo	IN	41.6809	-85.2771
Monmouth	CA	36.5656	-119.7405
Monmouth	IA	42.0751	-90.8822
Monmouth	IL	40.9142	-90.6431
Monmouth	OR	44.8513	-123.2286
Monmouth Beach	NJ	40.3359	-73.9856
Monmouth Junction	NJ	40.3761	-74.5579
Mono	CA	38.0321	-119.1474
Mono Vista	CA	38.0134	-120.27
Monomoscoy Island	MA	41.5759	-70.4992
Monon	IN	40.8642	-86.8786
Monona	IA	43.0498	-91.3911
Monona	WI	43.0539	-89.3335
Monongah	WV	39.4583	-80.2208
Monongahela	PA	40.1912	-79.9225
Monowi	NE	42.8307	-98.3296
Monroe	AR	34.734	-91.1068
Monroe	GA	33.7975	-83.7187
Monroe	IA	41.5189	-93.1037
Monroe	IN	40.7451	-84.9409
Monroe	LA	32.519	-92.0772
Monroe	MI	41.9166	-83.3843
Monroe	MO	39.6544	-91.7325
Monroe	NC	35.0016	-80.5613
Monroe	NE	41.4741	-97.5991
Monroe	NY	41.3177	-74.1857
Monroe	OH	39.446	-84.3658
Monroe	OK	34.9937	-94.5155
Monroe	OR	44.3169	-123.2989
Monroe	PA	41.7121	-76.4751
Monroe	SD	43.4865	-97.2167
Monroe	UT	38.623	-112.1196
Monroe	WA	47.8598	-121.984
Monroe	WI	42.6029	-89.638
Monroe Center	IL	42.0999	-88.9944
Monroe Manor	NJ	40.259	-74.4743
Monroe North	WA	47.883	-121.9869
Monroeville	AL	31.5162	-87.3277
Monroeville	IN	40.9736	-84.8677
Monroeville	OH	41.2438	-82.7026
Monroeville	PA	40.4263	-79.7614
Monrovia	CA	34.164	-117.9846
Monrovia	IN	39.5872	-86.4754
Monrovia	MD	39.3595	-77.2749
Monserrate	PR	18.4371	-66.3566
Monsey	NY	41.1095	-74.077
Monson	CA	36.4924	-119.3361
Monson Center	MA	42.0979	-72.2961
Mont Alto	PA	39.8404	-77.5557
Mont Belvieu	TX	29.8519	-94.8683
Mont Clare	PA	40.1367	-75.4993
Mont Ida	KS	38.2169	-95.364
Montague	CA	41.7271	-122.5305
Montague	MI	43.4126	-86.3631
Montague	TX	33.6653	-97.721
Montalvin Manor	CA	37.9976	-122.3301
Montana	MT	46.524	-111.9335
Montandon	PA	40.9655	-76.853
Montaqua	MT	45.5073	-108.9087
Montara	CA	37.5483	-122.4924
Montauk	NY	41.0475	-71.9464
Montcalm	WV	37.3522	-81.2493
Montclair	CA	34.0715	-117.6981
Montclair	VA	38.6138	-77.3416
Montclair State University	NJ	40.8659	-74.1984
Monte Alto	TX	26.3744	-97.9727
Monte Grande	PR	18.0894	-67.12
Monte Rio	CA	38.4736	-123.0262
Monte Sereno	CA	37.2404	-121.9882
Monte Verde	PR	18.0982	-66.62
Monte Vista	CO	37.5785	-106.1499
Monteagle	TN	35.2358	-85.8502
Montebello	CA	34.0154	-118.111
Montebello	NY	41.1308	-74.1101
Montecito	CA	34.4186	-119.6331
Montegut	LA	29.4406	-90.5608
Montello	NV	41.267	-114.1971
Montello	WI	43.7944	-89.3332
Monterey	CA	36.6012	-121.8831
Monterey	IN	41.1562	-86.4821
Monterey	KY	38.4248	-84.8714
Monterey	LA	31.4443	-91.7187
Monterey	TN	36.1446	-85.2643
Monterey	VA	38.4116	-79.5809
Monterey Park	CA	34.0484	-118.1332
Monterey Park	NM	34.7511	-106.6531
Monterey Park Tract	CA	37.5268	-121.0115
Montesano	WA	47.0147	-123.5857
Montevallo	AL	33.1261	-86.8477
Montevideo	MN	44.9502	-95.7154
Montezuma	CO	39.5815	-105.8676
Montezuma	GA	32.2973	-84.0191
Montezuma	IA	41.583	-92.5278
Montezuma	IN	39.791	-87.3694
Montezuma	KS	37.5924	-100.4501
Montezuma	OH	40.4894	-84.5498
Montezuma Creek	UT	37.2515	-109.3037
Montfort	WI	42.9699	-90.4333
Montgomery	AL	32.3485	-86.2673
Montgomery	GA	31.9479	-81.0979
Montgomery	IL	41.721	-88.3581
Montgomery	IN	38.6648	-87.0494
Montgomery	LA	31.6674	-92.8871
Montgomery	MD	39.1885	-77.2051
Montgomery	MI	41.776	-84.809
Montgomery	MN	44.4451	-93.5798
Montgomery	MO	38.9739	-91.5026
Montgomery	NY	41.5213	-74.2387
Montgomery	OH	39.2512	-84.348
Montgomery	PA	41.1737	-76.8688
Montgomery	TX	30.3931	-95.6941
Montgomery	WV	38.1734	-81.3197
Montgomery Creek	CA	40.8428	-121.9207
Montgomeryville	PA	40.2502	-75.2405
Monticello	AR	33.6248	-91.7937
Monticello	FL	30.5422	-83.8722
Monticello	GA	33.2959	-83.6866
Monticello	IA	42.2304	-91.1859
Monticello	IL	40.0335	-88.5741
Monticello	IN	40.7452	-86.7673
Monticello	KY	36.8411	-84.8513
Monticello	LA	30.4881	-91.0447
Monticello	MN	45.2979	-93.7983
Monticello	MO	40.119	-91.7131
Monticello	MS	31.5532	-90.1187
Monticello	NY	41.6525	-74.6878
Monticello	UT	37.8685	-109.3362
Monticello	WI	42.7447	-89.5903
Montier	MO	36.9817	-91.575
Montmorenci	IN	40.4711	-87.0326
Montour	IA	41.9803	-92.7151
Montour Falls	NY	42.3487	-76.8487
Montoursville	PA	41.2465	-76.9167
Montpelier	IA	41.4614	-90.8114
Montpelier	ID	42.326	-111.2988
Montpelier	IN	40.5498	-85.287
Montpelier	LA	30.6852	-90.6566
Montpelier	ND	46.699	-98.5885
Montpelier	OH	41.5842	-84.5916
Montpelier	VT	44.2664	-72.5715
Montreal	MO	37.9697	-92.5895
Montreal	WI	46.4332	-90.2419
Montreat	NC	35.648	-82.2992
Montrose	AR	33.2989	-91.4964
Montrose	CO	38.4688	-107.8589
Montrose	GA	32.5592	-83.1532
Montrose	IA	40.5253	-91.4184
Montrose	IL	39.166	-88.378
Montrose	MI	43.1763	-83.8932
Montrose	MN	45.0665	-93.9203
Montrose	MO	38.2586	-93.9824
Montrose	MS	32.1257	-89.2344
Montrose	NY	41.2389	-73.9438
Montrose	PA	41.8334	-75.8761
Montrose	SD	43.6998	-97.1844
Montrose	VA	37.5213	-77.3749
Montrose	WV	39.0673	-79.8143
Montrose Manor	PA	40.3063	-75.9872
Montrose-Ghent	OH	41.1567	-81.6436
Montross	VA	38.0924	-76.8159
Montura	FL	26.6428	-81.0938
Montvale	NJ	41.0546	-74.0473
Montvale	VA	37.3852	-79.7255
Montverde	FL	28.6025	-81.6741
Montz	LA	30.0248	-90.4604
Monument	CO	39.0744	-104.8442
Monument	KS	39.105	-101.0081
Monument	NM	32.6242	-103.2776
Monument	OR	44.8208	-119.4209
Monument	PA	41.1112	-77.7042
Monument Beach	MA	41.7189	-70.6
Monument Hills	CA	38.6641	-121.8754
Mooar	IA	40.4319	-91.4446
Moodus	CT	41.5019	-72.4355
Moody	AL	33.6034	-86.4938
Moody	TX	31.3066	-97.359
Moody AFB	GA	30.9696	-83.1943
Moodys	OK	36.0341	-94.9564
Mooers	NY	44.9636	-73.5955
Moon Lake	FL	28.2979	-82.6056
Moonachie	NJ	40.8413	-74.0577
Moonshine	LA	29.965	-90.813
Moorcroft	WY	44.2645	-104.9476
Moore	ID	43.7344	-113.3673
Moore	MT	46.975	-109.6951
Moore	OK	35.3285	-97.4748
Moore	TX	29.0579	-99.0058
Moore Haven	FL	26.8338	-81.0985
Moore Station	TX	32.1906	-95.5704
Moorefield	AR	35.7672	-91.5708
Moorefield	NE	40.6899	-100.4003
Moorefield	VA	38.9983	-77.4927
Moorefield	WV	39.0674	-78.9624
Mooreland	IN	39.9974	-85.2513
Mooreland	OK	36.4377	-99.2048
Moores Hill	IN	39.1129	-85.0891
Moores Mill	AL	34.8521	-86.5204
Moores Mill	PA	40.4931	-78.2665
Mooresboro	NC	35.2992	-81.6986
Mooresburg	TN	36.3507	-83.2352
Moorestown-Lenola	NJ	39.9661	-74.9616
Mooresville	AL	34.6259	-86.88
Mooresville	IN	39.6025	-86.3687
Mooresville	MO	39.7467	-93.7209
Mooresville	NC	35.5837	-80.8278
Mooreton	ND	46.2689	-96.8758
Mooreville	MS	34.2649	-88.5769
Moorhead	IA	41.9233	-95.8514
Moorhead	MN	46.8647	-96.7446
Moorhead	MS	33.4494	-90.5063
Mooringsport	LA	32.6794	-93.9602
Moorland	IA	42.4415	-94.2954
Moorland	KY	38.2724	-85.5803
Moorpark	CA	34.2859	-118.877
Moose Creek	AK	64.7164	-147.1666
Moose Lake	MN	46.4503	-92.761
Moose Pass	AK	60.5059	-149.4684
Moose Run	PA	40.9531	-77.8032
Moose Wilson Road	WY	43.5315	-110.8348
Moosic	PA	41.356	-75.7047
Moosup	CT	41.717	-71.8752
Moquino	NM	35.1699	-107.3639
Mora	MN	45.877	-93.2903
Mora	NM	35.9635	-105.3313
Mora	PR	18.4627	-67.0321
Morada	CA	38.0386	-121.2459
Moraga	CA	37.8457	-122.1232
Moraida	TX	26.4148	-98.9767
Moraine	OH	39.6975	-84.2427
Morales-Sanchez	TX	26.7876	-99.1147
Moran	KS	37.9165	-95.1714
Moran	TX	32.5472	-99.1665
Moravia	IA	40.8917	-92.82
Moravia	NY	42.7121	-76.4231
Moravian Falls	NC	36.1088	-81.1864
Morea	PA	40.7892	-76.1728
Moreauville	LA	31.0342	-91.9817
Morehead	KY	38.19	-83.4491
Morehead	NC	34.7279	-76.7391
Morehouse	MO	36.8464	-89.691
Moreland	GA	33.2864	-84.7696
Moreland	ID	43.2195	-112.4378
Moreland Hills	OH	41.4418	-81.4357
Morenci	AZ	33.0584	-109.3332
Morenci	MI	41.7227	-84.2168
Moreno Valley	CA	33.9233	-117.2057
Morgan	GA	31.5381	-84.6032
Morgan	LA	29.7103	-91.1915
Morgan	MN	44.4159	-94.9249
Morgan	MS	33.3787	-90.3462
Morgan	TX	32.0159	-97.6061
Morgan	UT	41.0414	-111.6802
Morgan Farm	TX	28.0055	-97.5535
Morgan Heights	CO	40.2875	-103.8274
Morgan Hill	CA	37.1325	-121.6419
Morgan Hill	PA	40.6665	-75.204
Morgan's Point	TX	29.6744	-95.0
Morgan's Point Resort	TX	31.1546	-97.4592
Morgandale	OH	41.267	-80.7958
Morganfield	KY	37.6889	-87.8814
Morganton	GA	34.875	-84.2443
Morganton	NC	35.7408	-81.7003
Morgantown	IN	39.3729	-86.2586
Morgantown	KY	37.2174	-86.7002
Morgantown	MS	31.575	-91.3521
Morgantown	PA	40.1501	-75.8873
Morgantown	WV	39.6375	-79.9469
Morganville	KS	39.4667	-97.2037
Morganville	NJ	40.3761	-74.2326
Morganza	LA	30.7381	-91.5916
Moriarty	NM	35.0034	-106.0444
Moriches	NY	40.8054	-72.827
Morland	KS	39.349	-100.0744
Morley	IA	42.0061	-91.2459
Morley	MI	43.4904	-85.4455
Morley	MO	37.0433	-89.6122
Mormon Lake	AZ	34.9116	-111.4481
Morning Glory	TX	31.5648	-106.2089
Morning Sun	IA	41.0941	-91.2506
Morningside	MD	38.8266	-76.8896
Morningside	NM	32.861	-104.3971
Morningside	SD	44.3676	-98.1814
Moro	AR	34.792	-90.988
Moro	IL	38.9252	-90.0264
Moro	OR	45.4838	-120.7333
Morocco	IN	40.9445	-87.4503
Morongo Valley	CA	34.0724	-116.5627
Moroni	UT	39.527	-111.5831
Morovis	PR	18.3269	-66.4061
Morral	OH	40.6914	-83.2098
Morrice	MI	42.836	-84.1845
Morrill	KS	39.9292	-95.6943
Morrill	NE	41.9641	-103.9248
Morrilton	AR	35.1555	-92.7389
Morris	AL	33.7462	-86.8008
Morris	IL	41.3802	-88.4243
Morris	IN	39.2843	-85.169
Morris	MN	45.5859	-95.9054
Morris	NY	42.5481	-75.2453
Morris	OK	35.6052	-95.8608
Morris Chapel	TN	35.3139	-88.3558
Morris Plains	NJ	40.8388	-74.4742
Morris Run	PA	41.6762	-77.0187
Morrisdale	PA	40.9489	-78.2283
Morrison	CO	39.6364	-105.206
Morrison	IA	42.343	-92.6733
Morrison	IL	41.8076	-89.9617
Morrison	MO	38.6701	-91.6325
Morrison	OK	36.2917	-97.0348
Morrison	TN	35.6071	-85.9074
Morrison Bluff	AR	35.382	-93.5189
Morrison Crossroads	AL	33.418	-85.4883
Morrisonville	IL	39.4217	-89.459
Morrisonville	NY	44.6937	-73.5589
Morriston	FL	29.2811	-82.44
Morristown	AZ	33.8559	-112.6129
Morristown	IN	39.6922	-85.7296
Morristown	MN	44.2252	-93.4452
Morristown	NJ	40.7966	-74.4773
Morristown	OH	40.0631	-81.0705
Morristown	SD	45.9386	-101.7188
Morristown	TN	36.2044	-83.3
Morrisville	MO	37.4786	-93.434
Morrisville	NC	35.8364	-78.839
Morrisville	NY	42.8987	-75.6448
Morrisville	PA	40.2076	-74.7803
Morrisville	VT	44.5572	-72.59
Morro Bay	CA	35.3668	-120.8683
Morrow	AR	35.8563	-94.4306
Morrow	GA	33.5783	-84.3356
Morrow	LA	30.8294	-92.082
Morrow	OH	39.3486	-84.1205
Morrowville	KS	39.8453	-97.1728
Morse	LA	30.1221	-92.4984
Morse	TX	36.066	-101.4769
Morse Bluff	NE	41.4309	-96.7665
Morton	IL	40.6137	-89.4668
Morton	MN	44.5533	-94.9843
Morton	MS	32.3455	-89.6591
Morton	PA	39.9116	-75.3268
Morton	TX	33.7248	-102.7592
Morton	WA	46.5574	-122.2814
Morton Grove	IL	42.0423	-87.789
Mortons Gap	KY	37.2422	-87.4675
Morven	GA	30.944	-83.5
Morven	NC	34.8643	-80.0
Mosby	MO	39.3156	-94.3071
Moscow	IA	41.5707	-91.0743
Moscow	ID	46.7306	-116.9989
Moscow	KS	37.3251	-101.2068
Moscow	MD	39.5383	-79.0097
Moscow	OH	38.8599	-84.2283
Moscow	PA	41.3422	-75.5279
Moscow	TN	35.0624	-89.3823
Moscow Mills	MO	38.9435	-90.9247
Moseleyville	KY	37.6795	-87.1957
Moselle	MS	31.5087	-89.2824
Moses Lake	WA	47.1279	-119.2764
Moses Lake North	WA	47.195	-119.3178
Moshannon	PA	41.0342	-78.0069
Mosheim	TN	36.1956	-82.9656
Mosheim	TX	31.6326	-97.5997
Mosier	OR	45.685	-121.3982
Mosinee	WI	44.7918	-89.6843
Moskowite Corner	CA	38.4439	-122.192
Mosquero	NM	35.7743	-103.9544
Mosquito Lake	AK	59.4751	-136.1991
Moss Beach	CA	37.5133	-122.4984
Moss Bluff	LA	30.3088	-93.2079
Moss Landing	CA	36.8054	-121.7866
Moss Point	MS	30.4259	-88.5327
Mosses	AL	32.1888	-86.6794
Mossville	IL	40.8171	-89.5704
Mossyrock	WA	46.5305	-122.4887
Motley	MN	46.3348	-94.6428
Motley	VA	37.0658	-79.35
Mott	ND	46.3744	-102.3189
Moulton	AL	34.4883	-87.2827
Moulton	IA	40.6855	-92.6763
Moulton	TX	29.5722	-97.1466
Moultrie	GA	31.1794	-83.7908
Mound	IL	37.0857	-89.163
Mound	KS	38.1395	-94.8212
Mound	LA	32.3318	-91.0245
Mound	MN	44.932	-93.6583
Mound	MO	40.1365	-95.2337
Mound	SD	45.7262	-100.0688
Mound	TX	31.3505	-97.6431
Mound Bayou	MS	33.8807	-90.7279
Mound Station	IL	40.0066	-90.8737
Mound Valley	KS	37.207	-95.4048
Moundridge	KS	38.2019	-97.5148
Mounds	IL	37.1162	-89.2029
Mounds	OK	35.8759	-96.0661
Mounds View	MN	45.1067	-93.2068
Moundsville	WV	39.9221	-80.7421
Moundville	AL	32.9965	-87.6275
Moundville	MO	37.7647	-94.4509
Mount Aetna	MD	39.5989	-77.6128
Mount Aetna	PA	40.4204	-76.2964
Mount Airy	GA	34.5235	-83.4972
Mount Airy	MD	39.3747	-77.1538
Mount Airy	NC	36.5085	-80.6145
Mount Angel	OR	45.0695	-122.7972
Mount Arlington	NJ	40.9208	-74.6408
Mount Auburn	IA	42.2573	-92.0939
Mount Auburn	IL	39.7654	-89.2593
Mount Auburn	IN	39.8113	-85.1885
Mount Ayr	IA	40.7141	-94.2372
Mount Ayr	IN	40.9523	-87.299
Mount Bethel	PA	40.8996	-75.1127
Mount Blanchard	OH	40.8985	-83.5567
Mount Briar	MD	39.4426	-77.6873
Mount Calm	TX	31.7563	-96.8817
Mount Calvary	WI	43.8238	-88.2411
Mount Carbon	PA	40.6733	-76.1884
Mount Carbon	WV	38.1437	-81.2889
Mount Carmel	FL	30.9915	-87.1244
Mount Carmel	IL	38.419	-87.7698
Mount Carmel	IN	39.4074	-84.8755
Mount Carmel	OH	39.0977	-84.2951
Mount Carmel	PA	40.7959	-76.412
Mount Carmel	SC	34.0185	-82.5044
Mount Carmel	TN	36.5649	-82.6678
Mount Carroll	IL	42.0948	-89.9769
Mount Charleston	NV	36.2625	-115.6139
Mount Clare	IL	39.0973	-89.8337
Mount Clemens	MI	42.5981	-82.8815
Mount Clifton	VA	38.7609	-78.7215
Mount Cobb	PA	41.4259	-75.4976
Mount Cory	OH	40.9349	-83.8236
Mount Crawford	VA	38.3609	-78.941
Mount Crested Butte	CO	38.9083	-106.9606
Mount Croghan	SC	34.7697	-80.2264
Mount Dora	FL	28.8133	-81.6334
Mount Eagle	PA	40.98	-77.7058
Mount Eaton	OH	40.6948	-81.7022
Mount Enterprise	TX	31.9116	-94.6828
Mount Ephraim	NJ	39.8795	-75.0918
Mount Erie	IL	38.5146	-88.2324
Mount Etna	IN	40.7411	-85.5619
Mount Gay-Shamrock	WV	37.8509	-82.023
Mount Gilead	NC	35.2164	-80.005
Mount Gilead	OH	40.554	-82.8279
Mount Gretna	PA	40.2456	-76.4715
Mount Gretna Heights	PA	40.2497	-76.4657
Mount Healthy	OH	39.2338	-84.5467
Mount Healthy Heights	OH	39.2712	-84.5699
Mount Hebron	CA	41.7856	-122.0079
Mount Hermon	CA	37.051	-122.0533
Mount Hermon	NJ	40.9219	-74.994
Mount Hermon	VA	36.6687	-79.4222
Mount Holly	AR	33.3072	-92.9502
Mount Holly	NC	35.3144	-81.0066
Mount Holly Springs	PA	40.1093	-77.1829
Mount Hood	OR	45.5339	-121.5662
Mount Hood Villages	OR	45.324	-121.9905
Mount Hope	KS	37.8726	-97.6552
Mount Hope	NJ	40.9187	-74.5509
Mount Hope	OH	40.6242	-81.7726
Mount Hope	WI	42.9696	-90.8596
Mount Hope	WV	37.8968	-81.1722
Mount Horeb	WI	43.006	-89.7315
Mount Ida	AR	34.5492	-93.6299
Mount Ivy	NY	41.1927	-74.0296
Mount Jackson	PA	40.9681	-80.4323
Mount Jackson	VA	38.7389	-78.6509
Mount Jewett	PA	41.7291	-78.6403
Mount Joy	PA	40.1106	-76.5057
Mount Judea	AR	35.9262	-93.0568
Mount Juliet	TN	36.1992	-86.5095
Mount Kisco	NY	41.2017	-73.7283
Mount Laguna	CA	32.8711	-116.4247
Mount Lebanon	LA	32.5052	-93.0499
Mount Lena	MD	39.554	-77.6219
Mount Leonard	MO	39.1254	-93.3945
Mount Moriah	MO	40.3293	-93.7971
Mount Morris	IL	42.0483	-89.4293
Mount Morris	MI	43.1177	-83.6987
Mount Morris	NY	42.7237	-77.8752
Mount Morris	PA	39.7332	-80.082
Mount Olive	AL	33.6693	-86.8755
Mount Olive	AR	36.0031	-92.0905
Mount Olive	IL	39.0727	-89.7279
Mount Olive	MS	31.7538	-89.6559
Mount Olive	NC	35.1998	-78.0661
Mount Olive	VA	38.978	-78.4534
Mount Oliver	PA	40.4113	-79.9856
Mount Olivet	KY	38.5309	-84.0339
Mount Orab	OH	39.0293	-83.9267
Mount Penn	PA	40.3286	-75.8897
Mount Pleasant	AR	35.9814	-91.7774
Mount Pleasant	IA	40.9622	-91.5472
Mount Pleasant	MI	43.5967	-84.776
Mount Pleasant	MS	34.954	-89.5256
Mount Pleasant	NC	35.3943	-80.4318
Mount Pleasant	OH	40.1759	-80.7997
Mount Pleasant	PA	40.1509	-79.5434
Mount Pleasant	SC	32.8084	-79.865
Mount Pleasant	TN	35.5481	-87.1869
Mount Pleasant	TX	33.1579	-94.9732
Mount Pleasant	UT	39.5407	-111.4559
Mount Pleasant	WI	42.7088	-87.8849
Mount Pleasant Mills	PA	40.7247	-77.0265
Mount Plymouth	FL	28.8039	-81.5345
Mount Pocono	PA	41.1225	-75.3578
Mount Prospect	IL	42.0642	-87.9374
Mount Pulaski	IL	40.0101	-89.2838
Mount Rainier	MD	38.9424	-76.9646
Mount Repose	OH	39.1896	-84.2206
Mount Royal	NJ	39.81	-75.2147
Mount Royal	PA	40.038	-76.887
Mount Savage	MD	39.6967	-78.8768
Mount Shasta	CA	41.3209	-122.3155
Mount Sidney	VA	38.255	-78.9713
Mount Sinai	NY	40.9418	-73.0202
Mount Sterling	IA	40.6185	-91.9354
Mount Sterling	IL	39.9854	-90.7641
Mount Sterling	KY	38.0655	-83.9488
Mount Sterling	OH	39.7133	-83.2735
Mount Sterling	WI	43.3162	-90.9292
Mount Summit	IN	40.0037	-85.3862
Mount Tabor	NJ	40.8723	-74.4739
Mount Taylor	NM	35.1241	-107.8075
Mount Union	IA	41.0577	-91.3914
Mount Union	PA	40.3841	-77.8815
Mount Vernon	AL	31.0877	-88.0132
Mount Vernon	AR	35.2236	-92.124
Mount Vernon	GA	32.1852	-82.5966
Mount Vernon	IA	41.9237	-91.4238
Mount Vernon	IL	38.3142	-88.9175
Mount Vernon	IN	37.937	-87.8959
Mount Vernon	KY	37.3571	-84.3329
Mount Vernon	MD	38.2396	-75.7853
Mount Vernon	MO	37.1048	-93.8187
Mount Vernon	NY	40.9131	-73.8293
Mount Vernon	OH	40.3862	-82.484
Mount Vernon	OR	44.4169	-119.1132
Mount Vernon	SD	43.7127	-98.2612
Mount Vernon	TX	33.1774	-95.2244
Mount Vernon	VA	38.7134	-77.1052
Mount Vernon	WA	48.4171	-122.3118
Mount Victory	OH	40.5337	-83.5211
Mount Vision	NY	42.5831	-75.0517
Mount Vista	WA	45.7373	-122.6316
Mount Washington	KY	38.0426	-85.556
Mount Wilson	NV	38.235	-114.4503
Mount Wolf	PA	40.0617	-76.7052
Mount Zion	GA	33.6426	-85.181
Mount Zion	IL	39.784	-88.885
Mountain	AK	62.0919	-163.6953
Mountain	CO	37.9324	-107.8577
Mountain	GA	34.9215	-83.3811
Mountain	ND	48.6843	-97.8648
Mountain	NV	41.8372	-115.9633
Mountain	TN	36.4696	-81.8049
Mountain	TX	30.0392	-97.8915
Mountain	WI	45.1864	-88.4681
Mountain Brook	AL	33.4915	-86.7345
Mountain Center	CA	33.7107	-116.7233
Mountain Dale	NY	41.6913	-74.5206
Mountain Gate	CA	40.7185	-122.3262
Mountain Green	UT	41.1477	-111.7876
Mountain Grove	MO	37.1342	-92.2663
Mountain Home	AR	36.3351	-92.384
Mountain Home	ID	43.1318	-115.6967
Mountain Home	NC	35.3703	-82.502
Mountain Home AFB	ID	43.0492	-115.8659
Mountain House	CA	37.7673	-121.5449
Mountain Iron	MN	47.5367	-92.6166
Mountain Lake	MN	43.9401	-94.9277
Mountain Lake	NJ	40.8598	-74.9876
Mountain Lake Park	MD	39.4	-79.3811
Mountain Lakes	NH	44.1247	-71.9578
Mountain Lakes	NJ	40.8909	-74.442
Mountain Lodge Park	NY	41.3865	-74.1418
Mountain Meadows	CA	35.0936	-118.4327
Mountain Meadows	CO	40.027	-105.3831
Mountain Mesa	CA	35.6411	-118.4046
Mountain Park	GA	33.8467	-84.1322
Mountain Park	OK	34.6988	-98.9523
Mountain Pine	AR	34.5696	-93.1715
Mountain Plains	SD	44.467	-103.8636
Mountain Ranch	CA	38.2117	-120.5311
Mountain Road	VA	36.7516	-78.9883
Mountain Top	PA	41.1353	-75.9044
Mountain View	AR	35.8616	-92.1097
Mountain View	CA	37.3997	-122.0793
Mountain View	CO	39.7748	-105.0567
Mountain View	HI	19.5345	-155.1844
Mountain View	MO	36.9937	-91.7019
Mountain View	NC	35.6831	-81.369
Mountain View	NM	35.0046	-108.3979
Mountain View	OK	35.0995	-98.7497
Mountain View	WY	42.8774	-106.4147
Mountain View Acres	CA	34.4976	-117.3472
Mountain View Colony	MT	46.068	-108.7213
Mountain View Ranches	AZ	35.2336	-111.4728
Mountainair	NM	34.5212	-106.2393
Mountainaire	AZ	35.0938	-111.6452
Mountainburg	AR	35.6496	-94.1624
Mountainhome	PA	41.1779	-75.2633
Mountainside	NJ	40.6807	-74.3603
Mountlake Terrace	WA	47.7943	-122.3026
Mountville	PA	40.0407	-76.4349
Mountville	SC	34.373	-81.9774
Movico	AL	31.0628	-88.0266
Moville	IA	42.4902	-96.0679
Mowbray Mountain	TN	35.2751	-85.2226
Moweaqua	IL	39.6258	-89.0214
Mowrystown	OH	39.0425	-83.7522
Moxee	WA	46.564	-120.3966
Moyers	OK	34.325	-95.6511
Moyie Springs	ID	48.7249	-116.1956
Moyock	NC	36.5012	-76.1733
Mt. Bullion	CA	37.5086	-120.0421
Mucarabones	PR	18.3907	-66.2177
Mud Bay	AK	59.1512	-135.3565
Mud Lake	ID	43.8429	-112.4795
Muddy	IL	37.7668	-88.5139
Muddy	MT	45.5798	-106.7754
Muenster	TX	33.653	-97.3757
Muhlenberg Park	PA	40.3868	-75.9398
Muir	MI	42.9984	-84.9352
Muir	PA	40.5943	-76.5187
Muir Beach	CA	37.8616	-122.5803
Mukilteo	WA	47.913	-122.3023
Mukwonago	WI	42.853	-88.3206
Mulat	FL	30.5598	-87.1301
Mulberry	AR	35.5085	-94.0748
Mulberry	FL	27.9054	-81.9883
Mulberry	IN	40.3458	-86.6673
Mulberry	KS	37.5561	-94.6234
Mulberry	NC	36.2257	-81.1652
Mulberry	OH	39.1975	-84.2511
Mulberry	OK	35.8687	-94.6994
Mulberry	SC	33.9589	-80.3291
Mulberry Grove	IL	38.9253	-89.2619
Muldraugh	KY	37.9366	-85.9915
Muldrow	OK	35.4034	-94.5975
Mule Barn	OK	36.2179	-96.3123
Muleshoe	TX	34.2292	-102.7284
Mulford	CO	39.4064	-107.166
Mulga	AL	33.5563	-86.9723
Mulhall	OK	36.1121	-97.3428
Mulino	OR	45.222	-122.5572
Mulkeytown	IL	37.9739	-89.1085
Mullan	ID	47.4688	-115.7964
Mullen	NE	42.043	-101.0446
Mullens	WV	37.5825	-81.3862
Mullica Hill	NJ	39.7207	-75.2101
Mulliken	MI	42.763	-84.8964
Mullin	TX	31.5552	-98.6657
Mullins	SC	34.204	-79.2536
Mullinville	KS	37.5886	-99.4756
Mulvane	KS	37.4765	-97.2354
Muncie	IL	40.1161	-87.843
Muncie	IN	40.1988	-85.3951
Muncy	PA	41.2022	-76.7855
Munday	TX	33.4471	-99.6239
Mundelein	IL	42.2691	-88.0115
Munden	KS	39.9126	-97.5384
Munds Park	AZ	34.938	-111.6282
Mundys Corner	PA	40.4431	-78.8325
Munford	AL	33.5276	-85.9538
Munford	TN	35.4429	-89.8159
Munfordville	KY	37.2789	-85.8987
Munhall	PA	40.3936	-79.901
Munich	ND	48.6734	-98.8387
Munising	MI	46.4309	-86.6194
Muniz	TX	26.2578	-98.0897
Munjor	KS	38.8089	-99.2675
Munnsville	NY	42.9765	-75.5865
Munroe Falls	OH	41.1396	-81.4361
Munsey Park	NY	40.799	-73.6799
Munson	FL	30.8291	-86.8897
Munsons Corners	NY	42.5738	-76.2021
Munster	IN	41.5469	-87.5046
Murchison	TX	32.2752	-95.7561
Murdo	SD	43.8894	-100.7142
Murdock	KS	37.6111	-97.9316
Murdock	MN	45.2234	-95.3946
Murdock	NE	40.9261	-96.2811
Murfreesboro	AR	34.0703	-93.6941
Murfreesboro	NC	36.442	-77.0977
Murfreesboro	TN	35.8539	-86.4212
Murillo	TX	26.2642	-98.1233
Murphy	ID	43.2121	-116.5485
Murphy	MO	38.4921	-90.4859
Murphy	NC	35.0943	-84.0249
Murphy	OK	36.1341	-95.2414
Murphy	TX	33.0164	-96.6082
Murphys	CA	38.1361	-120.4439
Murphys Estates	SC	33.6011	-81.946
Murphysboro	IL	37.7672	-89.3324
Murray	CT	41.1974	-73.2895
Murray	IA	41.0413	-93.9488
Murray	KY	36.6142	-88.3221
Murray	NE	40.9164	-95.9274
Murray	OH	39.5088	-82.1691
Murray	UT	40.6507	-111.8866
Murray Hill	KY	38.2909	-85.5876
Murraysville	NC	34.2916	-77.8423
Murrayville	IL	39.5818	-90.2518
Murrells Inlet	SC	33.5573	-79.0572
Murrieta	CA	33.5721	-117.1904
Murrysville	PA	40.4429	-79.6583
Murtaugh	ID	42.4917	-114.1623
Muscatine	IA	41.4191	-91.0679
Muscle Shoals	AL	34.7427	-87.6338
Muscoda	WI	43.1864	-90.4319
Muscotah	KS	39.5536	-95.5204
Muscoy	CA	34.1552	-117.3477
Muse	PA	40.2923	-80.2056
Musella	GA	32.8019	-84.0324
Muskego	WI	42.8714	-88.1343
Muskegon	MI	43.2265	-86.2572
Muskegon Heights	MI	43.2019	-86.241
Muskogee	OK	35.7438	-95.3564
Musselshell	MT	46.4942	-108.0963
Mustang	OK	35.3918	-97.7251
Mustang	TX	32.0124	-96.4317
Mustang Ridge	TX	30.0511	-97.7016
Muttontown	NY	40.8254	-73.5363
Mutual	OH	40.0794	-83.6369
Mutual	OK	36.2305	-99.168
Myers Corner	NY	41.5845	-73.8837
Myers Flat	CA	40.2655	-123.8755
Myerstown	PA	40.3721	-76.3056
Myersville	MD	39.5102	-77.5714
Mylo	ND	48.6358	-99.6179
Myra	TX	33.624	-97.3147
Myrtle	MN	43.5632	-93.163
Myrtle	MS	34.5605	-89.1179
Myrtle Beach	SC	33.7104	-78.886
Myrtle Creek	OR	43.0241	-123.2784
Myrtle Grove	FL	30.4145	-87.3028
Myrtle Grove	NC	34.1269	-77.8889
Myrtle Point	OR	43.0627	-124.1331
Myrtle Springs	TX	32.6241	-95.9364
Myrtletown	CA	40.7887	-124.1307
Myrtlewood	AL	32.2521	-87.9493
Mystic	CT	41.356	-71.9559
Mystic	IA	40.7792	-92.9444
Mystic Island	NJ	39.5656	-74.3824
Myton	UT	40.1933	-110.0625
Naalehu	HI	19.0698	-155.5751
Nabesna	AK	62.4965	-143.0074
Naches	WA	46.726	-120.6912
Nachusa	IL	41.8339	-89.3858
Naco	AZ	31.346	-109.9271
Nacogdoches	TX	31.6124	-94.652
Nada	TX	29.4155	-96.3786
Nadine	NM	32.6105	-103.1032
Nageezi	NM	36.2463	-107.7512
Nags Head	NC	35.9475	-75.6257
Naguabo	PR	18.2117	-65.737
Nahant	MA	42.4182	-70.9327
Nahunta	GA	31.2062	-81.9812
Nakaibito	NM	35.7826	-108.8039
Naknek	AK	58.7852	-156.8859
Nambe	NM	35.8984	-105.9667
Nampa	ID	43.5855	-116.5656
Nanafalia	AL	32.1114	-87.9958
Nanakuli	HI	21.3898	-158.155
Nanawale Estates	HI	19.5036	-154.9104
Nances Creek	AL	33.8555	-85.6691
Nankin	OH	40.9157	-82.2895
Nanticoke	MD	38.2655	-75.887
Nanticoke	PA	41.2005	-75.9997
Nanticoke Acres	MD	38.2579	-75.9058
Nantucket	MA	41.2714	-70.0959
Nanty-Glo	PA	40.4706	-78.834
Nanuet	NY	41.0955	-74.0159
Nanwalek	AK	59.3338	-151.9296
Naomi	PA	40.1093	-79.8441
Napa	CA	38.2979	-122.3007
Napakiak	AK	60.6905	-161.9856
Napanoch	NY	41.7526	-74.3719
Napaskiak	AK	60.7028	-161.7538
Napavine	WA	46.5868	-122.902
Napeague	NY	40.9985	-72.0642
Naper	NE	42.9642	-99.097
Naperville	IL	41.7492	-88.162
Napi Headquarters	NM	36.6505	-108.2145
Napier Field	AL	31.3149	-85.4549
Napili-Honokowai	HI	20.9733	-156.6651
Naplate	IL	41.3315	-88.8802
Naples	FL	26.1505	-81.7953
Naples	IL	39.7535	-90.6069
Naples	ME	43.9606	-70.6023
Naples	NY	42.6174	-77.4021
Naples	SD	44.7716	-97.513
Naples	TX	33.2019	-94.679
Naples	UT	40.4317	-109.4913
Naples Manor	FL	26.0897	-81.7248
Naples Park	FL	26.2629	-81.8113
Napoleon	IN	39.2043	-85.3279
Napoleon	MI	42.1645	-84.2438
Napoleon	MO	39.1285	-94.0888
Napoleon	ND	46.5039	-99.7683
Napoleon	OH	41.398	-84.125
Napoleonville	LA	29.9383	-91.0264
Naponee	NE	40.0747	-99.1386
Nappanee	IN	41.4461	-85.9968
Nara Visa	NM	35.6069	-103.1043
Naranja	FL	25.5161	-80.4219
Naranjito	PR	18.3028	-66.2496
Narberth	PA	40.0077	-75.2635
Narciso Pena	TX	26.3019	-98.6407
Narcissa	OK	36.801	-94.9279
Nardin	OK	36.8041	-97.4499
Narka	KS	39.9598	-97.4267
Narragansett Pier	RI	41.427	-71.4665
Narrows	VA	37.3313	-80.8093
Narrowsburg	NY	41.6011	-75.0508
Naschitti	NM	36.0626	-108.68
Naselle	WA	46.3705	-123.7816
Nash	ND	48.4778	-97.5245
Nash	OK	36.665	-98.052
Nash	TX	33.4472	-94.1345
Nashoba	OK	34.4807	-95.2103
Nashotah	WI	43.0888	-88.408
Nashport	OH	40.0728	-82.167
Nashua	IA	42.9504	-92.5425
Nashua	MN	46.0377	-96.306
Nashua	MT	48.1336	-106.3571
Nashua	NH	42.7491	-71.4905
Nashville	AR	33.9419	-93.8517
Nashville	GA	31.2057	-83.2464
Nashville	IL	38.3536	-89.378
Nashville	IN	39.2077	-86.2362
Nashville	KS	37.4384	-98.4228
Nashville	MI	42.603	-85.0939
Nashville	NC	35.9692	-77.9567
Nashville	OH	40.5958	-82.113
Nashville-Davidson metropolitan	TN	36.1718	-86.785
Nashwauk	MN	47.38	-93.1667
Nason	IL	38.176	-88.9663
Nassau	MN	45.0677	-96.4418
Nassau	NY	42.514	-73.6107
Nassau Bay	TX	29.5448	-95.0874
Nassau Lake	NY	42.5386	-73.6091
Nassau Village-Ratliff	FL	30.5108	-81.8088
Nassawadox	VA	37.4763	-75.8592
Natalbany	LA	30.5489	-90.4875
Natalia	TX	29.1855	-98.8521
Natchez	LA	31.6741	-93.0455
Natchez	MS	31.5424	-91.3856
Natchitoches	LA	31.7348	-93.1009
Nathalie	VA	36.9477	-78.9333
Nathrop	CO	38.7487	-106.0764
National	CA	32.6659	-117.0974
National	MD	39.6119	-78.9404
National Harbor	MD	38.7832	-77.0081
National Park	NJ	39.8673	-75.1856
Natoma	KS	39.1885	-99.0242
Natrona	PA	40.6119	-79.7225
Natrona Heights	PA	40.6237	-79.7262
Natural Bridge	AL	34.0904	-87.6014
Natural Bridge	NY	44.0715	-75.5002
Natural Steps	AR	34.8743	-92.4978
Naturita	CO	38.2183	-108.5666
Naubinway	MI	46.0898	-85.4551
Naugatuck	CT	41.4878	-73.0516
Naukati Bay	AK	55.8741	-133.195
Nauvoo	AL	33.9844	-87.4854
Nauvoo	IL	40.5445	-91.3828
Navajo	NM	35.9024	-109.0321
Navajo Dam	NM	36.8729	-107.6232
Navajo Mountain	UT	37.047	-110.7899
Naval Academy	MD	38.9848	-76.4826
Navarino	WI	44.6109	-88.4934
Navarre	FL	30.4161	-86.8887
Navarre	KS	38.8017	-97.1077
Navarre	OH	40.7277	-81.5158
Navarre Beach	FL	30.3764	-86.8937
Navarro	TX	32.0008	-96.3825
Navasota	TX	30.3864	-96.0907
Navassa	NC	34.2834	-78.0387
Navesink	NJ	40.4003	-74.0448
Navy	VA	38.8892	-77.3909
Navy Yard	WA	47.553	-122.6625
Naylor	GA	30.9102	-83.0742
Naylor	MO	36.5745	-90.6056
Naytahwaush	MN	47.2749	-95.6277
Nazareth	PA	40.74	-75.3126
Nazareth	TX	34.5419	-102.1023
Nazareth College	NY	43.1031	-77.5193
Nazlini	AZ	35.9112	-109.4747
Neah Bay	WA	48.361	-124.6116
Neahkahnie	OR	45.7323	-123.9398
Neal	KS	37.8338	-96.0808
Nealmont	PA	40.6666	-78.2188
Neapolis	OH	41.4906	-83.8747
Nebo	IL	39.4421	-90.7882
Nebo	KY	37.3832	-87.6416
Nebo	NC	35.7158	-81.9139
Nebraska	NE	40.6759	-95.8616
Necedah	WI	44.0221	-90.0751
Neche	ND	48.983	-97.5517
Neches	TX	31.8694	-95.4848
Neck	MO	37.2549	-94.4449
Nectar	AL	33.9798	-86.6206
Nederland	CO	39.9638	-105.5059
Nederland	TX	29.9693	-94.0017
Nedrow	NY	42.978	-76.1416
Needham	AL	31.987	-88.3366
Needham	IN	39.5312	-85.9716
Needham	MA	42.2816	-71.2424
Needles	CA	34.8134	-114.6266
Needmore	IN	38.9267	-86.5263
Needmore	PA	39.8475	-78.1432
Needville	TX	29.395	-95.8382
Neelyville	MO	36.5563	-90.5137
Neenah	WI	44.1649	-88.4796
Neeses	SC	33.5364	-81.1236
Neffs	OH	40.0392	-80.8155
Negaunee	MI	46.4966	-87.5919
Negley	OH	40.7927	-80.5359
Nehalem	OR	45.7195	-123.894
Nehawka	NE	40.8297	-95.9908
Neibert	WV	37.7833	-81.9308
Neihart	MT	46.9352	-110.7361
Neillsville	WI	44.5603	-90.5908
Neilton	WA	47.4031	-123.8782
Nekoma	IL	41.1719	-90.191
Nekoma	ND	48.5782	-98.3761
Nekoosa	WI	44.3132	-89.9079
Nelagoney	OK	36.626	-96.2441
Nelchina	AK	62.0104	-146.8299
Neligh	NE	42.1291	-98.0292
Nellie	OH	40.3385	-82.0714
Nellieburg	MS	32.397	-88.78
Nellis AFB	NV	36.2466	-115.0571
Nelliston	NY	42.9327	-74.6076
Nellysford	VA	37.9235	-78.8935
Nelson	AZ	32.4298	-111.2649
Nelson	GA	34.3792	-84.3706
Nelson	IL	41.7963	-89.6075
Nelson	MN	45.8865	-95.2649
Nelson	MO	38.9945	-93.0308
Nelson	NE	40.2012	-98.0686
Nelson	NV	35.7179	-114.8314
Nelson	WI	44.4196	-91.9973
Nelson Lagoon	AK	55.8366	-161.6358
Nelsonia	VA	37.8225	-75.5895
Nelsonville	NY	41.4295	-73.9499
Nelsonville	OH	39.4602	-82.2214
Nelsonville	WI	44.4902	-89.3035
Nemacolin	PA	39.8843	-79.9301
Nemaha	IA	42.5147	-95.0885
Nemaha	NE	40.3388	-95.676
Nenahnezad	NM	36.7308	-108.4345
Nenana	AK	64.5361	-149.0836
Nenzel	NE	42.9274	-101.1018
Neodesha	KS	37.4242	-95.6846
Neoga	IL	39.3216	-88.4503
Neola	IA	41.4519	-95.6189
Neola	UT	40.4348	-110.0308
Neopit	WI	44.9847	-88.8146
Neosho	MO	36.8475	-94.3977
Neosho	WI	43.3071	-88.5212
Neosho Falls	KS	38.006	-95.5553
Neosho Rapids	KS	38.3685	-95.9919
Neotsu	OR	44.9961	-123.9776
Nephi	UT	39.7047	-111.8333
Neponset	IL	41.2967	-89.7896
Neptune	NJ	40.2005	-74.0333
Neptune Beach	FL	30.3126	-81.3931
Nerstrand	MN	44.3429	-93.064
Nesbitt	TX	32.5894	-94.4465
Nescatunga	OK	36.7543	-98.1561
Nesco	NJ	39.6426	-74.6896
Nesconset	NY	40.8469	-73.152
Nescopeck	PA	41.053	-76.2123
Neshanic	NJ	40.5054	-74.712
Neshanic Station	NJ	40.5283	-74.7354
Neshkoro	WI	43.9651	-89.2158
Nesika Beach	OR	42.5077	-124.4022
Neskowin	OR	45.1208	-123.9763
Nespelem	WA	48.1669	-118.9721
Nespelem Community	WA	48.1625	-119.0487
Nesquehoning	PA	40.8781	-75.822
Ness	KS	38.4541	-99.9047
Nessen	MI	44.5206	-85.8718
Netarts	OR	45.4356	-123.9344
Netawaka	KS	39.603	-95.7189
Netcong	NJ	40.8992	-74.7008
Netos	TX	26.4108	-98.7585
Nett Lake	MN	48.1146	-93.0811
Nettie	WV	38.2175	-80.6993
Nettle Lake	OH	41.6779	-84.7259
Nettleton	MS	34.0831	-88.6263
Neuse Forest	NC	34.9651	-76.9443
Nevada	CA	39.2596	-121.0333
Nevada	IA	42.0175	-93.4697
Nevada	MO	37.8449	-94.3503
Nevada	OH	40.8188	-83.1312
Nevada	TX	33.0353	-96.3706
Neville	OH	38.813	-84.2099
Nevis	MN	46.9648	-94.843
New	ND	47.9891	-102.4883
New	NJ	40.7184	-75.0772
New	NY	41.1522	-73.9904
New Albany	IN	38.3122	-85.824
New Albany	KS	37.5678	-95.9363
New Albany	MS	34.4923	-89.0217
New Albany	OH	40.09	-82.7763
New Albany	PA	41.6012	-76.446
New Albin	IA	43.497	-91.2879
New Alexandria	OH	40.2916	-80.6751
New Alexandria	PA	40.3945	-79.4175
New Alluwe	OK	36.6101	-95.4886
New Amsterdam	IN	38.102	-86.2766
New Athens	IL	38.3189	-89.8736
New Athens	OH	40.1844	-80.9943
New Auburn	MN	44.6728	-94.232
New Auburn	WI	45.1988	-91.5663
New Augusta	MS	31.2034	-89.0293
New Baden	IL	38.5368	-89.7072
New Baltimore	MI	42.6853	-82.7376
New Baltimore	NY	42.4504	-73.795
New Baltimore	OH	39.2724	-84.6657
New Baltimore	PA	39.9835	-78.7723
New Baltimore	VA	38.742	-77.7169
New Bavaria	OH	41.2036	-84.1672
New Beaver	PA	40.8807	-80.3814
New Bedford	IL	41.5115	-89.7182
New Bedford	MA	41.6613	-70.9379
New Bedford	PA	41.0894	-80.4935
New Berlin	IL	39.7261	-89.9144
New Berlin	NY	42.624	-75.3353
New Berlin	PA	40.8816	-76.9812
New Berlin	TX	29.489	-98.1094
New Berlin	WI	42.972	-88.1292
New Berlinville	PA	40.3459	-75.6313
New Bern	NC	35.0959	-77.0705
New Bethlehem	PA	41.0063	-79.3253
New Blaine	AR	35.2925	-93.4191
New Bloomfield	MO	38.7172	-92.0917
New Bloomington	OH	40.5837	-83.3125
New Boston	IL	41.1704	-90.9998
New Boston	NH	42.9778	-71.6939
New Boston	OH	38.7513	-82.9362
New Boston	PA	40.7984	-76.1505
New Boston	TX	33.4611	-94.4191
New Braunfels	TX	29.6993	-98.1151
New Bremen	OH	40.4355	-84.3778
New Brighton	MN	45.0672	-93.2058
New Brighton	PA	40.7356	-80.3095
New Britain	CT	41.6766	-72.7862
New Britain	PA	40.2996	-75.1781
New Brockton	AL	31.3767	-85.919
New Brunswick	NJ	40.4867	-74.4444
New Buffalo	MI	41.7914	-86.7425
New Buffalo	PA	40.4543	-76.9705
New Burlington	OH	39.2656	-84.5546
New Burnside	IL	37.5782	-88.7733
New California	OH	40.1466	-83.2367
New Cambria	KS	38.879	-97.5066
New Cambria	MO	39.7767	-92.7513
New Canaan	CT	41.1417	-73.4901
New Canton	IL	39.6371	-91.0983
New Carlisle	IN	41.7066	-86.5072
New Carlisle	OH	39.9444	-84.0277
New Carrollton	MD	38.9656	-76.8775
New Cassel	NY	40.7602	-73.5649
New Castle	CO	39.5776	-107.5265
New Castle	DE	39.67	-75.5665
New Castle	IN	39.9198	-85.3701
New Castle	KY	38.4336	-85.1692
New Castle	PA	40.9956	-80.3458
New Castle	VA	37.501	-80.111
New Castle Northwest	PA	41.0221	-80.3558
New Centerville	PA	39.9423	-79.1917
New Chapel Hill	TX	32.2992	-95.1686
New Chicago	IN	41.5587	-87.2717
New Church	VA	37.9832	-75.5291
New Columbia	PA	41.0375	-76.8782
New Columbus	PA	41.1732	-76.2868
New Concord	OH	39.9937	-81.7381
New Cordell	OK	35.2969	-98.9838
New Cumberland	PA	40.2288	-76.8783
New Cumberland	WV	40.527	-80.6169
New Cuyama	CA	34.9431	-119.682
New Deal	TN	36.5139	-86.5629
New Deal	TX	33.7323	-101.8445
New Douglas	IL	38.9688	-89.6679
New Eagle	PA	40.2072	-79.9533
New Edinburg	AR	33.7562	-92.2404
New Effington	SD	45.8576	-96.915
New Egypt	NJ	40.0651	-74.5271
New Ellenton	SC	33.4196	-81.6824
New Elm Spring Colony	SD	43.4892	-97.8284
New England	GA	34.918	-85.4814
New England	ND	46.5408	-102.867
New Era	MI	43.5596	-86.3472
New Eucha	OK	36.3912	-94.8522
New Fairview	TX	33.1091	-97.4346
New Falcon	TX	26.6383	-99.0947
New Florence	MO	38.9085	-91.4548
New Florence	PA	40.3791	-79.0751
New Franklin	MO	39.0148	-92.7448
New Franklin	OH	40.9543	-81.5849
New Freedom	PA	39.7353	-76.6967
New Freeport	PA	39.7595	-80.4267
New Galilee	PA	40.8334	-80.401
New Germany	MN	44.8802	-93.9781
New Glarus	WI	42.8131	-89.6337
New Goshen	IN	39.5809	-87.4609
New Grand Chain	IL	37.2564	-89.0186
New Gretna	NJ	39.5878	-74.4545
New Hackensack	NY	41.6196	-73.86
New Hamburg	MO	37.132	-89.5983
New Hamburg	NY	41.5886	-73.9412
New Hamilton	MS	33.7471	-88.4428
New Hampshire	OH	40.554	-83.9532
New Hampton	IA	43.0562	-92.3147
New Hampton	MO	40.2648	-94.1951
New Hampton	NH	43.6106	-71.6528
New Harmony	IN	38.1286	-87.9309
New Harmony	UT	37.48	-113.3093
New Hartford	IA	42.5682	-92.6214
New Hartford	NY	43.071	-75.2886
New Hartford Center	CT	41.8809	-72.9728
New Haven	CT	41.3108	-72.925
New Haven	IA	43.2839	-92.6422
New Haven	IL	37.8984	-88.1268
New Haven	IN	41.0679	-85.0163
New Haven	KY	37.6592	-85.5891
New Haven	MI	42.7298	-82.797
New Haven	MO	38.605	-91.2178
New Haven	OH	41.0289	-82.6875
New Haven	VT	44.133	-73.1454
New Haven	WV	38.9882	-81.9673
New Hebron	MS	31.7332	-89.9833
New Hempstead	NY	41.1457	-74.051
New Holland	IL	40.1835	-89.5824
New Holland	OH	39.5545	-83.2595
New Holland	PA	40.1013	-76.0901
New Holland	SD	43.4287	-98.6073
New Holstein	WI	43.9492	-88.0949
New Home	TX	33.3269	-101.9117
New Hope	AL	34.538	-86.4124
New Hope	KY	37.626	-85.504
New Hope	MN	45.0359	-93.3869
New Hope	MS	33.4573	-88.3432
New Hope	NC	35.3782	-77.8922
New Hope	OR	42.3693	-123.3589
New Hope	PA	40.3614	-74.9568
New Hope	TN	34.9994	-85.6684
New Hope	TX	33.2119	-96.5587
New Hope	VA	38.1925	-78.8947
New Houlka	MS	34.0363	-89.0211
New Hyde Park	NY	40.7323	-73.6859
New Iberia	LA	30.0055	-91.8203
New Jerusalem	PA	40.4409	-75.7592
New Johnsonville	TN	36.0165	-87.9695
New Kensington	PA	40.5725	-79.7531
New Kent	VA	37.5095	-76.9862
New Kingman-Butler	AZ	35.2645	-114.0091
New Kingstown	PA	40.2335	-77.0694
New Knoxville	OH	40.4947	-84.315
New Lebanon	IN	39.0409	-87.4713
New Lebanon	OH	39.744	-84.3942
New Lebanon	PA	41.4201	-80.08
New Leipzig	ND	46.3758	-101.9516
New Lenox	IL	41.51	-87.97
New Lexington	OH	39.7168	-82.2067
New Liberty	IA	41.716	-90.8778
New Lisbon	IN	39.8623	-85.2627
New Lisbon	WI	43.8753	-90.1624
New Llano	LA	31.1057	-93.2696
New London	CT	41.333	-72.0962
New London	IA	40.9229	-91.4007
New London	IN	40.4431	-86.2738
New London	MN	45.2969	-94.9475
New London	MO	39.5842	-91.3989
New London	NC	35.4349	-80.2198
New London	NH	43.4157	-71.9861
New London	OH	41.0797	-82.4062
New London	TX	32.2694	-94.9298
New London	WI	44.3959	-88.7386
New Lothrop	MI	43.1173	-83.969
New Madison	OH	39.9671	-84.7081
New Madrid	MO	36.5864	-89.5512
New Marion	IN	39.0081	-85.3584
New Market	AL	34.8923	-86.4258
New Market	IA	40.7326	-94.9
New Market	IN	39.9526	-86.9215
New Market	MD	39.3914	-77.2734
New Market	MO	39.5018	-94.7994
New Market	PA	40.223	-76.8561
New Market	TN	36.0955	-83.557
New Market	VA	38.6452	-78.6711
New Marshfield	OH	39.3245	-82.2171
New Martinsville	WV	39.6456	-80.8627
New Meadows	ID	44.9713	-116.2852
New Melle	MO	38.7189	-90.8822
New Miami	OH	39.4321	-84.5406
New Miami Colony	MT	48.1912	-112.2804
New Middletown	IN	38.1644	-86.0507
New Middletown	OH	40.9655	-80.5583
New Milford	CT	41.5803	-73.4039
New Milford	IL	42.1691	-89.0698
New Milford	NJ	40.9342	-74.0195
New Milford	PA	41.8761	-75.7266
New Minden	IL	38.438	-89.3704
New Morgan	PA	40.1902	-75.9005
New Munich	MN	45.6308	-94.7525
New Munster	WI	42.5758	-88.2311
New Odanah	WI	46.5986	-90.6508
New Orleans	LA	30.0534	-89.9345
New Orleans Station	LA	29.8274	-90.025
New Oxford	PA	39.863	-77.0555
New Palestine	IN	39.7294	-85.8943
New Paltz	NY	41.7499	-74.0797
New Paris	IN	41.5019	-85.8255
New Paris	OH	39.8567	-84.7919
New Paris	PA	40.1084	-78.6431
New Pekin	IN	38.5021	-86.0144
New Philadelphia	OH	40.4865	-81.4402
New Philadelphia	PA	40.7178	-76.1167
New Pine Creek	CA	41.9873	-120.301
New Pine Creek	OR	42.0014	-120.3043
New Pittsburg	OH	40.8467	-82.0952
New Plymouth	ID	43.9704	-116.8188
New Point	IN	39.3096	-85.3269
New Port Richey	FL	28.2466	-82.7175
New Port Richey East	FL	28.2633	-82.6942
New Post	WI	45.9028	-91.2071
New Prague	MN	44.5457	-93.5756
New Preston	CT	41.6913	-73.3344
New Providence	IA	42.2813	-93.1716
New Providence	NJ	40.6989	-74.4066
New Richland	MN	43.8939	-93.4939
New Richmond	IN	40.1942	-86.9779
New Richmond	OH	38.9738	-84.2815
New Richmond	WI	45.1252	-92.5371
New Richmond	WV	37.5744	-81.4864
New Riegel	OH	41.0519	-83.319
New Ringgold	PA	40.6892	-75.9928
New River	AZ	33.8826	-112.0861
New River	VA	37.1429	-80.5958
New Roads	LA	30.6959	-91.4538
New Rochelle	NY	40.9232	-73.7793
New Rockford	ND	47.6796	-99.1377
New Rockport Colony	MT	47.8598	-112.0348
New Ross	IN	39.9646	-86.7142
New Salem	IL	39.7076	-90.8479
New Salem	KS	37.3143	-96.8897
New Salem	ND	46.843	-101.4179
New Salem	PA	39.9301	-79.826
New Salisbury	IN	38.314	-86.1001
New Sarpy	LA	29.9792	-90.3835
New Schaefferstown	PA	40.4534	-76.1692
New Seabury	MA	41.5749	-70.479
New Sharon	IA	41.4701	-92.651
New Site	AL	33.026	-85.7845
New Site	MS	34.5553	-88.4153
New Smyrna Beach	FL	29.0294	-80.9549
New Springfield	OH	40.9179	-80.6007
New Square	NY	41.141	-74.0294
New Stanton	PA	40.2223	-79.6088
New Straitsville	OH	39.5783	-82.2288
New Strawn	KS	38.264	-95.7427
New Stuyahok	AK	59.485	-157.3092
New Suffolk	NY	40.9968	-72.4775
New Summerfield	TX	31.9807	-95.115
New Tazewell	TN	36.4381	-83.6052
New Trenton	IN	39.309	-84.897
New Trier	MN	44.6038	-92.9328
New Tripoli	PA	40.6739	-75.7476
New Troy	MI	41.8818	-86.5424
New Ulm	MN	44.3121	-94.4689
New Ulm	TX	29.883	-96.496
New Underwood	SD	44.0975	-102.8469
New Union	AL	34.1337	-86.228
New Union	TN	35.534	-86.0832
New Vernon	NJ	40.7389	-74.4805
New Vienna	IA	42.5477	-91.1139
New Vienna	OH	39.3258	-83.6928
New Virginia	IA	41.1818	-93.7311
New Washington	IN	38.5696	-85.5601
New Washington	OH	40.9604	-82.8546
New Washington	PA	40.8209	-78.7026
New Waterford	OH	40.8478	-80.6188
New Waverly	TX	30.5398	-95.4821
New Wells	MO	37.554	-89.6245
New Weston	OH	40.337	-84.6436
New Whiteland	IN	39.5617	-86.0994
New Wilmington	PA	41.1176	-80.3315
New Windsor	MD	39.5429	-77.0992
New Windsor	NY	41.4698	-74.0318
New Witten	SD	43.4406	-100.082
New Woodville	OK	33.9688	-96.6548
New York	NY	40.6627	-73.9387
New York Mills	MN	46.5196	-95.3728
New York Mills	NY	43.1007	-75.2931
Newald	WI	45.7396	-88.7005
Newark	AR	35.7076	-91.4434
Newark	CA	37.5043	-122.0319
Newark	DE	39.6776	-75.7575
Newark	IL	41.5366	-88.5806
Newark	MD	38.2681	-75.2886
Newark	MO	39.9944	-91.9736
Newark	NJ	40.7242	-74.1726
Newark	NY	43.042	-77.094
Newark	OH	40.0715	-82.4242
Newark	TX	33.0135	-97.4884
Newark	WV	39.1201	-81.3874
Newark Valley	NY	42.2229	-76.1868
Newaygo	MI	43.4173	-85.7995
Newberg	OR	45.3072	-122.9602
Newbern	AL	32.5917	-87.5356
Newbern	IN	39.2365	-85.7452
Newbern	TN	36.1169	-89.2714
Newberry	FL	29.6458	-82.5946
Newberry	IN	38.9239	-87.0194
Newberry	MI	46.3538	-85.5098
Newberry	SC	34.2823	-81.6015
Newborn	GA	33.5161	-83.6957
Newburg	MO	37.9156	-91.9004
Newburg	ND	48.7139	-100.9126
Newburg	PA	40.8394	-78.685
Newburg	WI	43.4323	-88.0479
Newburg	WV	39.3889	-79.8536
Newburgh	IN	37.9493	-87.4055
Newburgh	NY	41.5032	-74.0196
Newburgh Heights	OH	41.4509	-81.6627
Newbury	KS	39.0824	-96.1741
Newbury	VT	44.0808	-72.0577
Newburyport	MA	42.8121	-70.8866
Newcastle	CA	38.8667	-121.132
Newcastle	ME	44.0486	-69.5333
Newcastle	NE	42.6524	-96.874
Newcastle	OK	35.2424	-97.5953
Newcastle	TX	33.1962	-98.7435
Newcastle	UT	37.6629	-113.5644
Newcastle	WA	47.5315	-122.1656
Newcastle	WY	43.8503	-104.1965
Newcomb	NM	36.2852	-108.7116
Newcomerstown	OH	40.2753	-81.596
Newdale	ID	43.8864	-111.6039
Newdale Colony	SD	44.29	-96.5243
Newell	CA	41.8887	-121.3602
Newell	IA	42.6097	-95.004
Newell	PA	40.0746	-79.8918
Newell	SD	44.7175	-103.4183
Newell	WV	40.6159	-80.5978
Newellton	LA	32.0726	-91.2393
Newfane	NY	43.2857	-78.6939
Newfane	VT	42.9874	-72.6559
Newfield	NJ	39.551	-75.0102
Newfield	NY	42.3575	-76.5938
Newfields	NH	43.0355	-70.939
Newfolden	MN	48.3567	-96.3297
Newfoundland	NJ	41.0554	-74.4292
Newhalen	AK	59.7371	-154.9024
Newhall	IA	41.9932	-91.9672
Newhope	AR	34.2223	-93.8774
Newington	CT	41.687	-72.7308
Newington	GA	32.5892	-81.506
Newington	VA	38.7341	-77.1979
Newington Forest	VA	38.738	-77.2352
Newkirk	NM	35.0635	-104.2715
Newkirk	OK	36.8818	-97.0553
Newland	NC	36.088	-81.9274
Newman	CA	37.3161	-121.0214
Newman	IL	39.797	-87.9877
Newman Grove	NE	41.7469	-97.7767
Newmanstown	PA	40.3515	-76.2117
Newmarket	NH	43.0757	-70.9407
Newnan	GA	33.3797	-84.7712
Newport	AR	35.6238	-91.2317
Newport	DE	39.7144	-75.6043
Newport	IN	39.8841	-87.4071
Newport	KY	39.0861	-84.4869
Newport	ME	44.8364	-69.2548
Newport	MN	44.8744	-92.9986
Newport	NC	34.7707	-76.8791
Newport	NE	42.6002	-99.3283
Newport	NH	43.3649	-72.1766
Newport	NJ	39.2915	-75.1698
Newport	NY	43.1868	-75.016
Newport	OH	39.398	-81.2208
Newport	OR	44.6214	-124.0438
Newport	PA	40.479	-77.1339
Newport	RI	41.4767	-71.3196
Newport	SC	34.9963	-81.0807
Newport	TN	35.9616	-83.1976
Newport	VT	44.9367	-72.2096
Newport	WA	48.1782	-117.0546
Newport Beach	CA	33.5973	-117.8904
Newport Center	VT	44.9524	-72.3061
Newport Colony	SD	45.6791	-97.9328
Newport East	RI	41.5159	-71.2866
Newport News	VA	37.0761	-76.522
Newry	PA	40.3933	-78.4357
Newry	SC	34.7248	-82.9146
Newsoms	VA	36.6262	-77.1248
Newtok	AK	60.9351	-164.6457
Newton	AL	31.3412	-85.5883
Newton	GA	31.3168	-84.3395
Newton	IA	41.6963	-93.0405
Newton	IL	38.9873	-88.1644
Newton	KS	38.0377	-97.345
Newton	MA	42.3318	-71.2084
Newton	MS	32.3301	-89.1475
Newton	NC	35.6622	-81.2323
Newton	NJ	41.0515	-74.7536
Newton	TX	30.8508	-93.7541
Newton	UT	41.8612	-111.9908
Newton Falls	OH	41.1926	-80.968
Newton Grove	NC	35.2512	-78.3537
Newton Hamilton	PA	40.393	-77.8353
Newtonia	MO	36.8793	-94.1837
Newtonville	IN	37.9989	-86.9397
Newtonville	NJ	39.5633	-74.8559
Newtown	CT	41.4119	-73.3119
Newtown	IN	40.2045	-87.1483
Newtown	MO	40.3746	-93.3324
Newtown	OH	39.1236	-84.3507
Newtown	PA	40.6532	-76.3456
Newtown	SC	34.4013	-79.3568
Newtown Grant	PA	40.2605	-74.9489
Newville	AL	31.4206	-85.3367
Newville	PA	40.1699	-77.4018
Ney	OH	41.3806	-84.5212
Neylandville	TX	33.1955	-96.0164
Nezperce	ID	46.2366	-116.2398
Niagara	ND	48.001	-97.877
Niagara	WI	45.7793	-88.0032
Niagara Falls	NY	43.0928	-79.0147
Niagara University	NY	43.1372	-79.0351
Niangua	MO	37.3889	-92.8301
Niantic	CT	41.3167	-72.1999
Niantic	IL	39.8541	-89.1653
Niarada	MT	47.8309	-114.5578
Nibbe	MT	45.9819	-108.0271
Nibley	UT	41.673	-111.8468
Nicasio	CA	38.0606	-122.7008
Nice	CA	39.1262	-122.8553
Niceville	FL	30.5288	-86.476
Nicholasville	KY	37.89	-84.5668
Nicholls	GA	31.5204	-82.6381
Nichols	IA	41.4797	-91.308
Nichols	NY	42.02	-76.3704
Nichols	SC	34.2352	-79.1491
Nichols	WI	44.5672	-88.4678
Nichols Hills	OK	35.5464	-97.5433
Nicholson	GA	34.1166	-83.4251
Nicholson	MS	30.4874	-89.6981
Nicholson	PA	41.6286	-75.7894
Nickelsville	VA	36.7488	-82.4172
Nickerson	KS	38.1489	-98.0883
Nickerson	NE	41.5347	-96.4708
Nicktown	PA	40.6138	-78.8047
Nicodemus	KS	39.3861	-99.6135
Nicolaus	CA	38.8982	-121.5728
Nicollet	MN	44.2746	-94.1881
Nicoma Park	OK	35.4918	-97.3243
Nicut	OK	35.6024	-94.5629
Niederwald	TX	29.9942	-97.7757
Nielsville	MN	47.5293	-96.8157
Nightmute	AK	60.4624	-164.8346
Nikep	MD	39.5516	-78.9977
Nikiski	AK	60.725	-151.2253
Nikolaevsk	AK	59.8296	-151.5964
Nikolai	AK	62.9991	-154.3749
Nikolski	AK	53.0079	-168.7185
Niland	CA	33.2387	-115.5144
Nile	WA	46.8349	-120.9438
Niles	IL	42.0279	-87.81
Niles	KS	38.9688	-97.4575
Niles	MI	41.8345	-86.2479
Niles	OH	41.1878	-80.7531
Nilwood	IL	39.3995	-89.8077
Nimmons	AR	36.3062	-90.0951
Nimrod	MN	46.6352	-94.8806
Nina	TX	26.2811	-98.581
Ninety Six	SC	34.1697	-82.0238
Nineveh	IN	39.3612	-86.0927
Ninilchik	AK	60.0613	-151.4042
Ninnekah	OK	34.964	-97.9447
Niobrara	NE	42.7499	-98.0315
Niota	IL	40.6144	-91.2877
Niota	TN	35.5172	-84.5499
Niotaze	KS	37.0673	-96.0145
Nipinnawasee	CA	37.4031	-119.7293
Nipomo	CA	35.0307	-120.4978
Niskayuna	NY	42.8049	-73.8874
Nisland	SD	44.673	-103.5538
Nisqually Indian Community	WA	47.0291	-122.6804
Nissequogue	NY	40.9027	-73.1862
Nisswa	MN	46.5007	-94.2978
Nitro	WV	38.4116	-81.8078
Nitta Yuma	MS	33.0236	-90.8487
Nittany	PA	40.9947	-77.5521
Niverville	NY	42.4491	-73.6484
Niwot	CO	40.0976	-105.1583
Nixa	MO	37.0451	-93.2959
Nixburg	AL	32.8555	-86.1008
Nixon	NV	39.828	-119.359
Nixon	PA	40.7858	-79.9375
Nixon	TN	35.1148	-88.2582
Nixon	TX	29.2697	-97.7659
No Name	CO	39.5597	-107.2928
Noank	CT	41.3375	-71.9976
Noatak	AK	67.5895	-163.0104
Noble	IL	38.6981	-88.2188
Noble	LA	31.6899	-93.6832
Noble	OK	35.1349	-97.3711
Noblestown	PA	40.3955	-80.2019
Noblesville	IN	40.0353	-86.0002
Nobleton	FL	28.6451	-82.2615
Nocatee	FL	30.0851	-81.4099
Nocona	TX	33.7836	-97.7302
Nocona Hills	TX	33.8486	-97.6349
Nodaway	IA	40.9361	-94.8974
Noel	MO	36.5412	-94.4895
Nogal	NM	33.5382	-105.7119
Nogales	AZ	31.3619	-110.9348
Nokesville	VA	38.693	-77.5764
Nokomis	FL	27.1238	-82.4358
Nokomis	IL	39.3003	-89.2852
Nolanville	TX	31.0725	-97.6051
Nolensville	TN	35.9571	-86.6719
Nolic	AZ	32.0342	-111.955
Noma	FL	30.9781	-85.621
Nome	AK	64.5057	-165.4153
Nome	ND	46.6758	-97.8163
Nome	TX	30.0323	-94.4205
Nondalton	AK	59.9752	-154.866
Nooksack	WA	48.9281	-122.3175
Noonan	ND	48.8903	-103.0103
Noonday	TX	32.2423	-95.3956
Noorvik	AK	66.8282	-161.0347
Nora	IL	42.4565	-89.9459
Nora	NE	40.1641	-97.9738
Nora Springs	IA	43.1441	-93.0089
Norborne	MO	39.3024	-93.676
Norbourne Estates	KY	38.2466	-85.6465
Norcatur	KS	39.8348	-100.1888
Norco	CA	33.9255	-117.552
Norco	LA	29.9983	-90.4045
Norcross	GA	33.9374	-84.2056
Norcross	MN	45.8687	-96.1964
Nord	CA	39.7738	-121.9549
Nordheim	TX	28.9238	-97.6141
Nordic	WY	43.0793	-110.9913
Norene	TN	36.0541	-86.2382
Norfeld Colony	SD	44.4233	-96.5562
Norfolk	CT	41.9917	-73.194
Norfolk	NE	42.0282	-97.4278
Norfolk	NY	44.7886	-74.988
Norfolk	VA	36.923	-76.2446
Norfork	AR	36.2095	-92.2778
Norge	OK	34.9888	-97.994
Norlina	NC	36.445	-78.195
Normal	IL	40.5197	-88.9907
Norman	AR	34.459	-93.6768
Norman	NC	35.1698	-79.7232
Norman	NE	40.4792	-98.7921
Norman	OK	35.2406	-97.3453
Norman Park	GA	31.269	-83.6845
Normandy	MO	38.7071	-90.3009
Normandy	TN	35.4522	-86.2582
Normandy	TX	28.9099	-100.598
Normandy Park	WA	47.433	-122.3447
Normangee	TX	31.0302	-96.1157
Normanna	TX	28.5277	-97.783
Noroton	CT	41.0584	-73.4905
Noroton Heights	CT	41.0741	-73.4972
Norphlet	AR	33.3199	-92.662
Norridge	IL	41.9637	-87.8232
Norridgewock	ME	44.7228	-69.7631
Norrie	CO	39.3281	-106.6563
Norris	IL	37.9786	-88.3278
Norris	MT	45.5731	-111.6913
Norris	SC	34.7661	-82.7525
Norris	SD	43.4723	-101.1928
Norris	TN	36.2137	-84.0629
Norris Canyon	CA	37.7458	-121.9881
Norristown	GA	32.507	-82.4986
Norristown	PA	40.1221	-75.3399
North	IL	37.9912	-89.0639
North	SC	33.6164	-81.103
North Acomita	NM	35.0673	-107.5648
North Adams	MA	42.6756	-73.1181
North Adams	MI	41.9707	-84.5252
North Alamo	TX	26.2161	-98.1266
North Amityville	NY	40.7005	-73.4119
North Anson	ME	44.8639	-69.899
North Apollo	PA	40.5938	-79.5566
North Arlington	NJ	40.7863	-74.1262
North Attleborough	MA	41.9705	-71.3349
North Auburn	CA	38.9307	-121.0811
North Augusta	SC	33.5233	-81.9566
North Aurora	IL	41.8087	-88.342
North Babylon	NY	40.7315	-73.3249
North Ballston Spa	NY	43.0196	-73.8522
North Baltimore	OH	41.1798	-83.6683
North Barrington	IL	42.2069	-88.1289
North Bay	FL	25.8491	-80.151
North Bay	NY	43.2285	-75.7444
North Bay	WI	42.7642	-87.7806
North Bay Shore	NY	40.7602	-73.2617
North Beach	MD	38.7077	-76.5345
North Beach Haven	NJ	39.6004	-74.2116
North Belle Vernon	PA	40.132	-79.864
North Bellmore	NY	40.6903	-73.539
North Bellport	NY	40.7868	-72.9457
North Bend	NE	41.462	-96.7858
North Bend	OH	39.1492	-84.7353
North Bend	OR	43.4072	-124.2345
North Bend	PA	41.347	-77.7027
North Bend	WA	47.488	-121.7688
North Bennington	VT	42.9206	-73.2409
North Berwick	ME	43.2962	-70.731
North Bethesda	MD	39.0368	-77.1203
North Blenheim	NY	42.4718	-74.4526
North Bonneville	WA	45.6414	-121.9727
North Boston	NY	42.6773	-78.7793
North Braddock	PA	40.4017	-79.8537
North Branch	MI	43.2286	-83.192
North Branch	MN	45.5109	-92.9443
North Brentwood	MD	38.9448	-76.9507
North Brookfield	MA	42.2712	-72.0842
North Brooksville	FL	28.5774	-82.3319
North Browning	MT	48.5712	-113.0314
North Buena Vista	IA	42.6727	-90.9613
North Caldwell	NJ	40.8645	-74.26
North Canton	OH	40.8741	-81.3971
North Cape May	NJ	38.9808	-74.951
North Carrollton	MS	33.5186	-89.9194
North Catasauqua	PA	40.6636	-75.4739
North Charleroi	PA	40.1504	-79.9081
North Charleston	SC	32.9179	-80.065
North Chevy Chase	MD	39.0021	-77.0741
North Chicago	IL	42.3167	-87.8592
North Clarendon	VT	43.5712	-72.9685
North Cleveland	TX	30.3625	-95.1011
North College Hill	OH	39.2171	-84.552
North Collins	NY	42.5948	-78.9369
North Conway	NH	44.0357	-71.1172
North Corbin	KY	36.9656	-84.0956
North Courtland	AL	34.68	-87.3057
North Creek	NY	43.6913	-73.9855
North Crossett	AR	33.1741	-91.9317
North Crows Nest	IN	39.8661	-86.1625
North DeLand	FL	29.0484	-81.2965
North Decatur	GA	33.8073	-84.2889
North Druid Hills	GA	33.8195	-84.3267
North Eagle Butte	SD	45.0215	-101.2309
North East	MD	39.608	-75.9417
North East	PA	42.2134	-79.8334
North Eastham	MA	41.8333	-70.0038
North Edwards	CA	35.0473	-117.8094
North El Monte	CA	34.1029	-118.0239
North English	IA	41.5168	-92.0777
North Enid	OK	36.4458	-97.8634
North Escobares	TX	26.4325	-98.9719
North Fair Oaks	CA	37.4754	-122.2035
North Fairfield	OH	41.1048	-82.6128
North Falmouth	MA	41.642	-70.6307
North Fond du Lac	WI	43.811	-88.4855
North Fork	AZ	34.0106	-109.9595
North Fork	CA	37.2346	-119.521
North Fort Lewis	WA	47.1213	-122.5946
North Fort Myers	FL	26.718	-81.8458
North Freedom	WI	43.458	-89.8538
North Garden	VA	37.9627	-78.6311
North Gate	CA	37.9055	-121.9979
North Gates	NY	43.1716	-77.7071
North Granby	CT	42.016	-72.8432
North Granville	NY	43.4515	-73.3581
North Great River	NY	40.7562	-73.1631
North Grosvenor Dale	CT	41.9862	-71.9033
North Grove	IN	40.613	-85.9652
North Haledon	NJ	40.9636	-74.1853
North Hampton	OH	39.9893	-83.944
North Harlem Colony	MT	48.5843	-108.7556
North Hartland	VT	43.597	-72.3597
North Hartsville	SC	34.4026	-80.0723
North Haven	CT	41.3815	-72.8564
North Haven	NY	41.0233	-72.314
North Haverhill	NH	44.0945	-72.0223
North Henderson	IL	41.0904	-90.4748
North High Shoals	GA	33.8288	-83.5016
North Highlands	CA	38.6713	-121.3721
North Hills	NY	40.7764	-73.6778
North Hills	WV	39.3151	-81.5088
North Hobbs	NM	32.7733	-103.1234
North Hodge	LA	32.2825	-92.7184
North Hornell	NY	42.3454	-77.6605
North Hudson	WI	44.9958	-92.755
North Hurley	NM	32.7198	-108.1285
North Hyde Park	VT	44.6642	-72.5889
North Industry	OH	40.7362	-81.3728
North Irwin	PA	40.3389	-79.7114
North Johns	AL	33.3678	-87.1007
North Judson	IN	41.2161	-86.777
North Kansas	MO	39.1396	-94.5648
North Kensington	MD	39.0392	-77.0716
North Key Largo	FL	25.2608	-80.3216
North Kingsville	OH	41.9254	-80.6757
North La Junta	CO	37.9996	-103.5232
North Lake	WI	43.1553	-88.3674
North Lakeport	CA	39.0866	-122.9094
North Lakes	AK	61.6184	-149.3107
North Lakeville	MA	41.86	-70.9393
North Las Vegas	NV	36.2899	-115.0892
North Lauderdale	FL	26.2125	-80.2214
North Laurel	MD	39.1288	-76.8466
North Lawrence	OH	40.8419	-81.6399
North Lewisburg	OH	40.2206	-83.5579
North Liberty	IA	41.7436	-91.6112
North Liberty	IN	41.5324	-86.4281
North Light Plant	NM	36.867	-108.0331
North Lilbourn	MO	36.6018	-89.622
North Lima	OH	40.9474	-80.664
North Lindenhurst	NY	40.7072	-73.386
North Little Rock	AR	34.7818	-92.2351
North Logan	UT	41.7755	-111.8067
North Loup	NE	41.4954	-98.7727
North Lynbrook	NY	40.6686	-73.6736
North Lynnwood	WA	47.8533	-122.2763
North Madison	OH	41.8298	-81.051
North Manchester	IN	41.0043	-85.7756
North Mankato	MN	44.1827	-94.0411
North Massapequa	NY	40.703	-73.4691
North Merrick	NY	40.6884	-73.5606
North Merritt Island	FL	28.4611	-80.7131
North Miami	FL	25.9008	-80.1686
North Miami	OK	36.9201	-94.8797
North Miami Beach	FL	25.93	-80.1652
North Middletown	KY	38.1425	-84.1102
North Middletown	NJ	40.439	-74.1185
North Muskegon	MI	43.2522	-86.2708
North Myrtle Beach	SC	33.8229	-78.6999
North New Hyde Park	NY	40.7458	-73.6878
North Newton	KS	38.0776	-97.3463
North Oaks	MN	45.1048	-93.1011
North Ogden	UT	41.3146	-111.9597
North Olmsted	OH	41.4149	-81.9191
North Omak	WA	48.444	-119.4458
North Palm Beach	FL	26.8203	-80.0569
North Patchogue	NY	40.784	-73.0239
North Pearsall	TX	28.9216	-99.0949
North Pekin	IL	40.6136	-89.6254
North Pembroke	MA	42.0977	-70.7833
North Perry	OH	41.8003	-81.1241
North Philipsburg	PA	40.9092	-78.2087
North Plainfield	NJ	40.6213	-74.4395
North Plains	OR	45.5975	-122.9947
North Platte	NE	41.1253	-100.7634
North Plymouth	MA	41.9753	-70.6806
North Pole	AK	64.7527	-147.3627
North Port	FL	27.0582	-82.198
North Potomac	MD	39.0968	-77.2385
North Powder	OR	45.03	-117.9204
North Pownal	VT	42.7986	-73.2573
North Prairie	WI	42.9409	-88.4021
North Puyallup	WA	47.1989	-122.2784
North Randall	OH	41.4318	-81.5303
North Redington Beach	FL	27.8197	-82.8232
North Richland Hills	TX	32.8606	-97.2191
North Richmond	CA	37.9653	-122.3706
North Ridgeville	OH	41.3863	-82.0228
North River	ND	46.9505	-96.8033
North River Shores	FL	27.2217	-80.2761
North Riverside	IL	41.8461	-87.8263
North Robinson	OH	40.7924	-82.8568
North Rock Springs	WY	41.6691	-109.2879
North Rose	NY	43.1872	-76.8864
North Royalton	OH	41.3159	-81.7481
North Salem	IN	39.86	-86.6437
North Salt Lake	UT	40.8471	-111.9188
North San Juan	CA	39.3718	-121.1061
North San Pedro	TX	27.8027	-97.682
North San Ysidro	NM	35.4746	-105.566
North Santee	SC	33.5422	-80.4141
North Sarasota	FL	27.3566	-82.5223
North Scituate	MA	42.2128	-70.7663
North Sea	NY	40.9315	-72.406
North Seekonk	MA	41.8846	-71.3304
North Shore	CA	33.5146	-115.911
North Shore	VA	37.0831	-79.6484
North Sioux	SD	42.5309	-96.4996
North Spearfish	SD	44.5107	-103.9045
North Springfield	VA	38.8028	-77.2011
North Springfield	VT	43.3299	-72.5338
North St. Paul	MN	45.0135	-93.0018
North Star	DE	39.7525	-75.7349
North Star	OH	40.3243	-84.5689
North Sultan	WA	47.8827	-121.8229
North Syracuse	NY	43.1339	-76.1304
North Terre Haute	IN	39.537	-87.3653
North Tonawanda	NY	43.0492	-78.8712
North Topsail Beach	NC	34.4885	-77.4375
North Towanda	PA	41.7888	-76.4538
North Troy	VT	44.9963	-72.4035
North Tunica	MS	34.7031	-90.3797
North Tustin	CA	33.7635	-117.7947
North Utica	IL	41.3536	-89.0196
North Vacherie	LA	30.0075	-90.7119
North Valley	NM	35.1731	-106.6228
North Valley Stream	NY	40.6843	-73.7081
North Vandergrift	PA	40.6087	-79.5518
North Vernon	IN	39.0149	-85.6301
North Wales	PA	40.2112	-75.2744
North Walpole	NH	43.1469	-72.4466
North Wantagh	NY	40.6939	-73.5164
North Warren	PA	41.8831	-79.1664
North Washington	CO	39.8077	-104.98
North Washington	IA	43.1171	-92.4151
North Washington	PA	41.0488	-79.8143
North Webster	IN	41.3238	-85.6986
North Weeki Wachee	FL	28.5536	-82.5549
North Westminster	VT	43.1224	-72.4564
North Westport	MA	41.6731	-71.1111
North Wildwood	NJ	39.0059	-74.7975
North Wilkesboro	NC	36.1728	-81.1389
North Windham	ME	43.8263	-70.4313
North Woodstock	NH	44.0396	-71.6954
North Yelm	WA	46.9661	-122.6136
North York	PA	39.978	-76.7309
North Zanesville	OH	39.9862	-81.9923
Northampton	MA	42.327	-72.6746
Northampton	NY	40.8752	-72.6841
Northampton	PA	40.6882	-75.4874
Northboro	IA	40.6073	-95.2925
Northborough	MA	42.312	-71.6477
Northbrook	IL	42.1287	-87.8352
Northbrook	OH	39.2467	-84.5796
Northchase	NC	34.3078	-77.8775
Northdale	FL	28.1046	-82.5281
Northeast Harbor	ME	44.2902	-68.2909
Northeast Ithaca	NY	42.4686	-76.4634
Northern Cambria	PA	40.6571	-78.7777
Northfield	IL	42.103	-87.7774
Northfield	KY	38.2858	-85.6363
Northfield	MA	42.7132	-72.4227
Northfield	MN	44.4556	-93.1703
Northfield	NJ	39.3731	-74.5541
Northfield	OH	41.3389	-81.5268
Northfield	VT	44.1465	-72.6571
Northford	CT	41.3958	-72.7832
Northfork	WV	37.4196	-81.4274
Northgate	OH	39.253	-84.5927
Northglenn	CO	39.9116	-104.9821
Northlake	IL	41.9143	-87.9055
Northlake	SC	34.5706	-82.6843
Northlake	TX	33.0738	-97.2562
Northlakes	NC	35.7805	-81.3678
Northmoor	MO	39.1845	-94.6055
Northome	MN	47.8744	-94.2683
Northport	AL	33.2576	-87.5964
Northport	MI	45.1303	-85.6177
Northport	NY	40.904	-73.345
Northport	WA	48.9158	-117.7797
Northport	WI	44.405	-88.8113
Northridge	OH	39.9971	-83.777
Northrop	MN	43.736	-94.4366
Northumberland	PA	40.8972	-76.793
Northvale	NJ	41.0129	-73.9486
Northview	MI	43.0399	-85.6034
Northville	MI	42.4362	-83.4883
Northville	NY	40.9756	-72.6302
Northville	SD	45.1554	-98.5793
Northway	AK	63.0008	-141.5413
Northwest	NC	34.316	-78.1448
Northwest Harbor	NY	41.0138	-72.2204
Northwest Harborcreek	PA	42.1482	-79.9947
Northwest Harwich	MA	41.6936	-70.1053
Northwest Harwinton	CT	41.7764	-73.0795
Northwest Ithaca	NY	42.4585	-76.5351
Northwest Stanwood	WA	48.2623	-122.3501
Northwood	IA	43.4441	-93.216
Northwood	ND	47.7314	-97.5652
Northwood	OH	41.6101	-83.4827
Northwood	PA	40.6864	-78.2271
Northwoods	MO	38.7035	-90.2824
Norton	KS	39.8362	-99.8916
Norton	OH	41.0289	-81.6455
Norton	VA	36.9315	-82.626
Norton	WV	38.9316	-79.9691
Norton Center	MA	41.9745	-71.1885
Norton Shores	MI	43.1695	-86.2354
Nortonville	KS	39.4154	-95.33
Nortonville	KY	37.1851	-87.4554
Norvelt	PA	40.205	-79.497
Norwalk	CA	33.9076	-118.0835
Norwalk	CT	41.0927	-73.4198
Norwalk	IA	41.4837	-93.6955
Norwalk	OH	41.2446	-82.6089
Norwalk	WI	43.8342	-90.6269
Norway	IA	41.9022	-91.9228
Norway	IN	40.775	-86.7724
Norway	KS	39.6965	-97.7738
Norway	ME	44.2308	-70.5634
Norway	MI	45.7986	-87.914
Norway	SC	33.4498	-81.1267
Norwich	CT	41.548	-72.0895
Norwich	KS	37.4572	-97.8479
Norwich	NY	42.5333	-75.5228
Norwich	OH	39.9846	-81.7922
Norwich	VT	43.718	-72.3057
Norwood	CO	38.1284	-108.2922
Norwood	GA	33.4627	-82.706
Norwood	IL	40.7078	-89.6995
Norwood	KY	38.2522	-85.6109
Norwood	LA	30.9734	-91.1103
Norwood	MA	42.1874	-71.196
Norwood	MI	45.2319	-85.381
Norwood	MO	37.1072	-92.4189
Norwood	NC	35.2328	-80.1108
Norwood	NJ	40.992	-73.9506
Norwood	NY	44.7483	-74.9967
Norwood	OH	39.1605	-84.4536
Norwood	OK	35.8447	-95.1512
Norwood	PA	39.886	-75.2958
Norwood Court	MO	38.7141	-90.2895
Norwood Young America	MN	44.7721	-93.9173
Notasulga	AL	32.5554	-85.6686
Notchietown	OK	35.5854	-95.0895
Notre Dame	IN	41.7003	-86.2387
Nottingham	PA	39.7478	-76.0316
Nottoway Court House	VA	37.1271	-78.0711
Notus	ID	43.7269	-116.8004
Novato	CA	38.0851	-122.5483
Novelty	MO	40.0125	-92.2072
Novi	MI	42.4785	-83.4868
Novice	TX	31.9872	-99.6253
Novinger	MO	40.2344	-92.707
Nowata	OK	36.6993	-95.6375
Nowthen	MN	45.3431	-93.4496
Noxapater	MS	32.9936	-89.0635
Noxen	PA	41.422	-76.0692
Noxon	MT	47.985	-115.7709
Noyack	NY	40.9787	-72.346
Nuangola	PA	41.1584	-75.978
Nubieber	CA	41.0966	-121.1822
Nucla	CO	38.2667	-108.5487
Nuevo	CA	33.8011	-117.1414
Nuiqsut	AK	70.2135	-150.9897
Nulato	AK	64.6913	-158.2754
Numa	IA	40.6856	-92.9801
Numidia	PA	40.8786	-76.4047
Nunam Iqua	AK	62.5069	-164.9006
Nunapitchuk	AK	60.8818	-162.4646
Nunda	NY	42.58	-77.9379
Nunda	SD	44.1599	-97.0194
Nunez	GA	32.492	-82.3467
Nunica	MI	43.0852	-86.0748
Nunn	CO	40.7137	-104.7888
Nuremberg	PA	40.9378	-76.1685
Nutrioso	AZ	33.9513	-109.2062
Nutter Fort	WV	39.2604	-80.3265
Nyack	NY	41.093	-73.9152
Nye	MT	45.434	-109.8069
Nyona Lake	IN	40.9654	-86.1867
Nyssa	OR	43.8779	-116.9956
O'Brien	OR	42.0799	-123.7046
O'Brien	TX	33.3802	-99.8438
O'Donnell	TX	32.9652	-101.8308
O'Fallon	IL	38.6	-89.9154
O'Fallon	MO	38.7847	-90.7207
O'Kean	AR	36.1715	-90.8183
O'Neill	NE	42.4615	-98.647
Oacoma	SD	43.8045	-99.3661
Oahe Acres	SD	44.4648	-100.3449
Oak	NC	35.9625	-77.3051
Oak	NE	40.2382	-97.9036
Oak	UT	39.3747	-112.3383
Oak Beach	NY	40.6386	-73.2765
Oak Bluffs	MA	41.4538	-70.5649
Oak Brook	IL	41.8364	-87.9532
Oak Creek	CO	40.274	-106.9576
Oak Creek	WI	42.8787	-87.8987
Oak Creek Canyon	AZ	34.9489	-111.7504
Oak Forest	IL	41.6067	-87.7533
Oak Glen	CA	34.041	-116.9623
Oak Grove	AL	33.1904	-86.3037
Oak Grove	AR	35.3648	-92.9642
Oak Grove	IL	41.4119	-90.5742
Oak Grove	KY	36.6738	-87.4225
Oak Grove	LA	32.8624	-91.3912
Oak Grove	MN	45.3484	-93.3273
Oak Grove	MO	39.007	-94.1284
Oak Grove	MS	31.2867	-89.4145
Oak Grove	OK	36.2056	-96.3384
Oak Grove	OR	45.4127	-122.6344
Oak Grove	SC	33.983	-81.1514
Oak Grove	TN	36.4251	-82.4341
Oak Grove	TX	32.5332	-96.3186
Oak Grove	VA	38.9834	-77.4155
Oak Grove Heights	AR	36.1264	-90.5034
Oak Hall	VA	37.9308	-75.5469
Oak Harbor	OH	41.5051	-83.135
Oak Harbor	WA	48.2938	-122.6282
Oak Hill	AL	31.9216	-87.0852
Oak Hill	FL	28.877	-80.835
Oak Hill	KS	39.2465	-97.343
Oak Hill	ME	43.5964	-70.3409
Oak Hill	MI	44.2197	-86.3031
Oak Hill	OH	38.8973	-82.5693
Oak Hill	TN	36.0684	-86.7931
Oak Hill	WV	37.972	-81.1579
Oak Hill-Piney	OK	36.3787	-94.7266
Oak Hills	CA	34.3899	-117.4031
Oak Hills	IA	40.7555	-91.1497
Oak Hills	OR	45.5404	-122.8413
Oak Hills	PA	40.8263	-79.9151
Oak Hills Place	LA	30.3707	-91.0877
Oak Island	NC	33.9133	-78.1198
Oak Island	TX	29.6629	-94.6881
Oak Lane	PA	40.0562	-75.1146
Oak Lane Colony	SD	43.5099	-97.7412
Oak Lawn	IL	41.7139	-87.7528
Oak Leaf	TX	32.5225	-96.8493
Oak Level	VA	36.7948	-79.9414
Oak Park	CA	34.185	-118.7669
Oak Park	GA	32.3644	-82.324
Oak Park	IL	41.8872	-87.7899
Oak Park	MI	42.4649	-83.1824
Oak Park Heights	MN	45.0334	-92.8102
Oak Point	TX	33.1705	-96.9875
Oak Ridge	FL	28.4728	-81.4167
Oak Ridge	LA	32.6244	-91.7731
Oak Ridge	MO	37.4987	-89.7299
Oak Ridge	NC	36.1741	-79.9922
Oak Ridge	NJ	41.031	-74.4982
Oak Ridge	TN	35.9665	-84.2905
Oak Ridge	TX	32.626	-96.2684
Oak Ridge North	TX	30.157	-95.4421
Oak Run	CA	40.6942	-122.025
Oak Run	IL	40.9599	-90.1301
Oak Shores	CA	35.7608	-120.9828
Oak Springs	AZ	35.476	-109.1318
Oak Trail Shores	TX	32.4896	-97.8338
Oak Valley	NJ	39.8063	-75.1588
Oak Valley	TX	32.0291	-96.5174
Oak View	CA	34.403	-119.299
Oakboro	NC	35.2285	-80.3342
Oakbrook	KY	38.9967	-84.6804
Oakbrook Terrace	IL	41.8536	-87.969
Oakdale	CA	37.7617	-120.8464
Oakdale	IL	38.2648	-89.5035
Oakdale	LA	30.8164	-92.6559
Oakdale	MN	44.9875	-92.9636
Oakdale	NE	42.0701	-97.9672
Oakdale	NY	40.7378	-73.1347
Oakdale	PA	40.4002	-80.1872
Oakdale	TN	35.9927	-84.5567
Oakdale	WI	43.9622	-90.3791
Oakes	ND	46.1397	-98.0871
Oakesdale	WA	47.1305	-117.2464
Oakfield	ME	46.102	-68.1516
Oakfield	NY	43.065	-78.271
Oakfield	WI	43.6841	-88.5486
Oakford	IL	40.1009	-89.9653
Oakhaven	AR	33.7294	-93.6208
Oakhurst	CA	37.3414	-119.6262
Oakhurst	NJ	40.2615	-74.0266
Oakhurst	OK	36.0806	-96.0624
Oakhurst	TX	30.74	-95.3114
Oakland	AR	36.4604	-92.5718
Oakland	CA	37.7698	-122.2257
Oakland	FL	28.5521	-81.6367
Oakland	IA	41.3104	-95.3997
Oakland	IL	39.6578	-88.0279
Oakland	IN	38.338	-87.3491
Oakland	KY	37.0462	-86.2469
Oakland	MD	39.4171	-79.4024
Oakland	ME	44.5525	-69.7061
Oakland	MO	38.5768	-90.3849
Oakland	MS	34.0576	-89.9132
Oakland	NE	41.8351	-96.4671
Oakland	NJ	41.031	-74.2405
Oakland	OK	34.0932	-96.8024
Oakland	OR	43.423	-123.2972
Oakland	PA	40.3055	-78.8818
Oakland	SC	33.9894	-80.4959
Oakland	TN	35.2261	-89.5382
Oakland Acres	IA	41.7209	-92.8199
Oakland Park	FL	26.1791	-80.1524
Oaklawn-Sunview	KS	37.6084	-97.2985
Oakleaf Plantation	FL	30.174	-81.8364
Oakley	CA	37.9961	-121.6936
Oakley	ID	42.2421	-113.8831
Oakley	KS	39.1235	-100.845
Oakley	MI	43.1434	-84.1686
Oakley	UT	40.7405	-111.2741
Oakley	WY	41.751	-110.5261
Oaklyn	NJ	39.9023	-75.0806
Oakman	AL	33.7143	-87.3887
Oakmont	PA	40.5198	-79.8367
Oakridge	OR	43.7451	-122.465
Oaks	MO	39.197	-94.572
Oaks	OK	36.1698	-94.8529
Oaks	PA	40.1316	-75.4565
Oakton	VA	38.8894	-77.3022
Oaktown	IN	38.8717	-87.4412
Oakvale	WV	37.3321	-80.9729
Oakview	MO	39.2085	-94.5704
Oakville	CA	38.4384	-122.4068
Oakville	CT	41.589	-73.0905
Oakville	IA	41.098	-91.0438
Oakville	IN	40.0797	-85.3893
Oakville	MO	38.4498	-90.3184
Oakville	WA	46.8401	-123.2335
Oakwood	GA	34.2221	-83.8849
Oakwood	IL	40.1101	-87.7769
Oakwood	MO	39.2005	-94.5705
Oakwood	OH	41.3673	-81.5037
Oakwood	OK	35.9316	-98.7031
Oakwood	PA	41.0109	-80.3795
Oakwood	TX	31.5848	-95.8499
Oakwood Hills	IL	42.2481	-88.24
Oakwood Park	MO	39.2047	-94.5738
Oark	AR	35.695	-93.575
Oasis	CA	33.5275	-116.1261
Oasis	NM	32.9277	-107.3164
Oasis	NV	41.0286	-114.4763
Oasis	UT	39.2923	-112.629
Oatfield	OR	45.4125	-122.5941
Oatman	AZ	35.0274	-114.3839
Oberlin	KS	39.823	-100.5307
Oberlin	LA	30.6081	-92.775
Oberlin	OH	41.2861	-82.2196
Oberlin	PA	40.2398	-76.8157
Oberon	ND	47.9239	-99.2056
Obert	NE	42.6895	-97.0272
Obetz	OH	39.8644	-82.9446
Obion	TN	36.2558	-89.1826
Oblong	IL	39.0023	-87.9105
Ocala	FL	29.1775	-82.151
Ocala Estates	FL	29.2018	-82.3098
Occidental	CA	38.4004	-122.9349
Occoquan	VA	38.6817	-77.2619
Ocean	FL	30.4399	-86.6072
Ocean	MD	38.3931	-75.0712
Ocean	NJ	39.2695	-74.5998
Ocean	WA	47.0825	-124.1569
Ocean Acres	NJ	39.742	-74.2811
Ocean Beach	NY	40.6463	-73.1565
Ocean Bluff-Brant Rock	MA	42.1022	-70.6576
Ocean Breeze	FL	27.241	-80.2257
Ocean Gate	NJ	39.9265	-74.1348
Ocean Grove	MA	41.7288	-71.2092
Ocean Grove	NJ	40.2118	-74.0069
Ocean Isle Beach	NC	33.8876	-78.4621
Ocean Park	WA	46.4967	-124.0414
Ocean Pines	MD	38.3848	-75.148
Ocean Pointe	HI	21.3135	-158.0272
Ocean Ridge	FL	26.5309	-80.0468
Ocean Shores	WA	46.9654	-124.1472
Ocean Springs	MS	30.4027	-88.7886
Ocean View	DE	38.5265	-75.1097
Ocean View	NJ	39.2013	-74.7437
Oceana	WV	37.6934	-81.6299
Oceano	CA	35.1016	-120.6082
Oceanport	NJ	40.316	-74.0205
Oceanside	CA	33.2246	-117.3063
Oceanside	NY	40.633	-73.6377
Oceanside	OR	45.4549	-123.9613
Oceanville	NJ	39.482	-74.4526
Oceola	OH	40.8441	-83.0948
Ochelata	OK	36.6027	-95.9751
Ocheyedan	IA	43.4182	-95.5367
Ochlocknee	GA	30.9754	-84.0506
Ochoco West	OR	44.4033	-120.9208
Ocilla	GA	31.5986	-83.2498
Ocklawaha	FL	29.0459	-81.9349
Ocoee	FL	28.5788	-81.533
Ocoee	TN	35.1235	-84.7167
Oconee	GA	32.8535	-82.9577
Oconee	IL	39.2863	-89.1066
Oconomowoc	WI	43.1004	-88.4927
Oconomowoc Lake	WI	43.1038	-88.4497
Oconto	NE	41.1417	-99.7619
Oconto	WI	44.8927	-87.8685
Oconto Falls	WI	44.8753	-88.1455
Ocosta	WA	46.8855	-124.0325
Ocotillo	CA	32.7431	-116.0019
Ocracoke	NC	35.0732	-75.9985
Octa	OH	39.6134	-83.6106
Octavia	NE	41.3474	-97.059
Odanah	WI	46.5941	-90.678
Odebolt	IA	42.3118	-95.2544
Odell	IL	41.0023	-88.5235
Odell	NE	40.0503	-96.8016
Odell	OR	45.6355	-121.5522
Odem	TX	27.9462	-97.5875
Oden	AR	34.6231	-93.7836
Oden	MI	45.4251	-84.8258
Odenton	MD	39.0661	-76.6938
Odenville	AL	33.7009	-86.4234
Odessa	DE	39.4565	-75.6596
Odessa	FL	28.1823	-82.5504
Odessa	MN	45.2622	-96.3335
Odessa	MO	38.9994	-93.9664
Odessa	NE	40.6991	-99.2544
Odessa	NY	42.335	-76.7881
Odessa	TX	31.8805	-102.3453
Odessa	WA	47.3326	-118.6894
Odin	IL	38.6159	-89.0541
Odin	KS	38.573	-98.6167
Odin	MN	43.8673	-94.7428
Odon	IN	38.8423	-86.9885
Odum	GA	31.6719	-82.0242
Oelrichs	SD	43.182	-103.2334
Oelwein	IA	42.6716	-91.9128
Offerle	KS	37.8907	-99.5603
Offerman	GA	31.4099	-82.1143
Offutt AFB	NE	41.121	-95.9211
Ogallah	KS	38.9946	-99.7326
Ogallala	NE	41.1296	-101.7207
Ogden	AR	33.5859	-94.0469
Ogden	IA	42.0395	-94.0283
Ogden	IL	40.1151	-87.9563
Ogden	KS	39.1109	-96.7024
Ogden	NC	34.2634	-77.789
Ogden	UT	41.2284	-111.9681
Ogden Dunes	IN	41.6287	-87.1925
Ogdensburg	NJ	41.0801	-74.5976
Ogdensburg	NY	44.7092	-75.4633
Ogdensburg	WI	44.4572	-89.0243
Ogema	MN	47.1023	-95.9166
Ogema	WI	45.4566	-90.3003
Ogilvie	MN	45.8298	-93.423
Oglala	SD	43.1916	-102.7097
Oglesby	IL	41.2932	-89.071
Oglesby	TX	31.4186	-97.5113
Oglethorpe	GA	32.2932	-84.0628
Ohatchee	AL	33.7898	-86.0291
Ohio	IL	41.555	-89.4603
Ohio	OH	40.7703	-84.6162
Ohiopyle	PA	39.8641	-79.4947
Ohioville	PA	40.6847	-80.4837
Ohiowa	NE	40.4136	-97.4524
Ohkay Owingeh	NM	36.0453	-106.0459
Ohlman	IL	39.3434	-89.2185
Ohoopee	GA	32.1817	-82.222
Oil	LA	32.7458	-93.9751
Oil	PA	41.4288	-79.7078
Oil Trough	AR	35.6292	-91.4612
Oildale	CA	35.4293	-119.0306
Oilton	OK	36.0827	-96.5814
Oilton	TX	27.4693	-98.9672
Ojai	CA	34.4492	-119.2467
Ojo Amarillo	NM	36.6941	-108.3704
Ojo Caliente	NM	36.3147	-106.0374
Ojo Encino	NM	35.9525	-107.3445
Ojo Sarco	NM	36.1249	-105.7845
Ojus	FL	25.9546	-80.1714
Okabena	MN	43.7393	-95.3188
Okahumpka	FL	28.7459	-81.8962
Okanogan	WA	48.3673	-119.5788
Okarche	OK	35.7249	-97.9757
Okaton	SD	43.8521	-100.8814
Okauchee Lake	WI	43.1259	-88.4392
Okawville	IL	38.4344	-89.548
Okay	OK	35.865	-95.3077
Okeechobee	FL	27.2416	-80.8293
Okeene	OK	36.1171	-98.3167
Okemah	OK	35.4293	-96.3003
Okemos	MI	42.7091	-84.4143
Oketo	KS	39.9632	-96.599
Oklahoma	OK	35.4671	-97.5137
Oklahoma	PA	41.1117	-78.7331
Oklaunion	TX	34.1294	-99.1442
Oklee	MN	47.8387	-95.8495
Okmulgee	OK	35.6252	-95.954
Okoboji	IA	43.3881	-95.1332
Okolona	AR	34.0005	-93.3376
Okolona	MS	34.0051	-88.7477
Okreek	SD	43.3485	-100.3887
Oktaha	OK	35.5775	-95.4779
Ola	AR	35.0314	-93.224
Ola	SD	43.6005	-99.2114
Olancha	CA	36.2698	-118.0013
Olanta	SC	33.9362	-79.9318
Olar	SC	33.1799	-81.1853
Olathe	CO	38.6084	-107.9833
Olathe	KS	38.882	-94.8201
Olcott	NY	43.3308	-78.7198
Old	ME	44.9542	-68.7397
Old	NM	32.5124	-107.9232
Old Agency	MT	47.3252	-114.2975
Old Appleton	MO	37.5939	-89.7107
Old Bennington	VT	42.8849	-73.2143
Old Bethpage	NY	40.7508	-73.4584
Old Bridge	NJ	40.3954	-74.3312
Old Brookville	NY	40.8365	-73.6051
Old Brownsboro Place	KY	38.2893	-85.6131
Old Elm Spring Colony	SD	43.4918	-97.8043
Old Eucha	OK	36.3551	-94.9379
Old Field	NY	40.9667	-73.131
Old Fig Garden	CA	36.7988	-119.8051
Old Forge	NY	43.7064	-74.9691
Old Forge	PA	41.3704	-75.7409
Old Fort	NC	35.6303	-82.178
Old Fort	OH	41.2419	-83.1514
Old Green	OK	35.9853	-94.6082
Old Greenwich	CT	41.0201	-73.5677
Old Harbor	AK	57.2188	-153.3297
Old Hill	CT	41.1499	-73.3794
Old Hundred	NC	34.8245	-79.5921
Old Jamestown	MO	38.8349	-90.2851
Old Jefferson	LA	30.3775	-91.006
Old Miakka	FL	27.3187	-82.2793
Old Mill Creek	IL	42.4331	-87.9822
Old Monroe	MO	38.9342	-90.7491
Old Mystic	CT	41.3836	-71.9862
Old Orchard	PA	40.6575	-75.2609
Old Orchard Beach	ME	43.5338	-70.3568
Old Ripley	IL	38.8927	-89.5721
Old River	CA	35.2671	-119.1055
Old River-Winfree	TX	29.8744	-94.8267
Old Saybrook Center	CT	41.2866	-72.3582
Old Shawneetown	IL	37.6971	-88.1389
Old Station	CA	40.6732	-121.4133
Old Stine	CA	35.3478	-119.0469
Old Tappan	NJ	41.0233	-73.9842
Old Washington	OH	40.0376	-81.4442
Old Westbury	NY	40.7865	-73.5975
Olde Stockdale	CA	35.3476	-119.0794
Olde West Chester	OH	39.3352	-84.4035
Oldenburg	IN	39.3388	-85.2048
Oldham	SD	44.2282	-97.3095
Olds	IA	41.1343	-91.544
Oldsmar	FL	28.0484	-82.6713
Oldtown	ID	48.1825	-117.018
Oldtown	MD	39.545	-78.6147
Oldwick	NJ	40.6675	-74.7394
Olean	MO	38.4104	-92.53
Olean	NY	42.0839	-78.4351
Oley	PA	40.3898	-75.7872
Olga	FL	26.7082	-81.6934
Olimpo	PR	18.0032	-66.1101
Olin	IA	41.9975	-91.1412
Olinda	HI	20.8278	-156.2916
Olivarez	TX	26.2285	-97.9931
Olive	OK	36.0238	-96.4815
Olive Branch	IL	37.1837	-89.3495
Olive Branch	MS	34.9558	-89.8412
Olive Hill	KY	38.3058	-83.1682
Olivehurst	CA	39.0795	-121.5567
Oliver	GA	32.5231	-81.5363
Oliver	PA	39.9153	-79.7213
Oliver	WI	46.6458	-92.1847
Oliver Springs	TN	36.0399	-84.3285
Olivet	IL	39.9461	-87.6396
Olivet	KS	38.4815	-95.7513
Olivet	MI	42.4431	-84.9303
Olivet	NJ	39.5381	-75.1763
Olivet	SD	43.243	-97.6747
Olivet	TN	35.2048	-88.1939
Olivette	MO	38.6724	-90.3786
Olivia	MN	44.777	-94.9971
Olivia	PA	40.714	-78.2003
Olivia Lopez de Gutierrez	TX	26.3276	-98.7167
Oljato-Monument Valley	AZ	36.9872	-110.2096
Oljato-Monument Valley	UT	37.0307	-110.2511
Olla	LA	31.8981	-92.2404
Ollie	IA	41.1992	-92.0923
Olmito	TX	26.0276	-97.5401
Olmito and Olmito	TX	26.34	-98.642
Olmitz	KS	38.5164	-98.9366
Olmos Park	TX	29.4749	-98.4866
Olmsted	IL	37.1824	-89.084
Olmsted Falls	OH	41.3657	-81.9038
Olney	IL	38.7281	-88.0842
Olney	MD	39.1443	-77.0714
Olney	MT	48.547	-114.5726
Olney	TX	33.3641	-98.7585
Olney Springs	CO	38.1663	-103.9445
Olowalu	HI	20.8277	-156.6195
Olpe	KS	38.2647	-96.1651
Olsburg	KS	39.4321	-96.616
Olton	TX	34.1802	-102.137
Olustee	OK	34.5478	-99.4241
Olympia	SC	33.9739	-81.0361
Olympia	WA	47.0406	-122.895
Olympia Fields	IL	41.522	-87.6916
Olympia Heights	FL	25.7279	-80.339
Olympian	MO	38.1348	-90.4582
Olyphant	PA	41.4515	-75.5758
Omaha	AR	36.4616	-93.19
Omaha	IL	37.8897	-88.3064
Omaha	NE	41.2627	-96.0535
Omaha	TX	33.1827	-94.7385
Omak	WA	48.4223	-119.5306
Omao	HI	21.9366	-159.4857
Omar	WV	37.7576	-81.998
Omega	GA	31.339	-83.5937
Omena	MI	45.0625	-85.5983
Omer	MI	44.0489	-83.8573
Omro	WI	44.039	-88.737
On Top of the World	FL	29.1058	-82.2866
Ona	FL	27.483	-81.9097
Onaga	KS	39.4893	-96.1702
Onaka	SD	45.1912	-99.4647
Onalaska	TX	30.8238	-95.1107
Onalaska	WA	46.5782	-122.7111
Onalaska	WI	43.8897	-91.2044
Onamia	MN	46.0703	-93.6671
Onancock	VA	37.71	-75.7437
Onarga	IL	40.7153	-88.0108
Onawa	IA	42.0265	-96.0909
Onaway	ID	46.9282	-116.8896
Onaway	MI	45.3585	-84.2272
One Loudoun	VA	39.0504	-77.4548
Oneida	AR	34.4605	-90.7867
Oneida	IL	41.0722	-90.2247
Oneida	KS	39.8668	-95.9398
Oneida	KY	37.2729	-83.6471
Oneida	NY	43.0704	-75.6736
Oneida	PA	40.9072	-76.1238
Oneida	TN	36.5157	-84.5108
Oneida Castle	NY	43.0812	-75.6331
Onekama	MI	44.3656	-86.2021
Oneonta	AL	33.947	-86.4898
Oneonta	NY	42.4548	-75.0669
Ong	NE	40.3983	-97.8392
Onida	SD	44.7049	-100.0675
Onley	VA	37.6913	-75.7171
Ono	CA	40.4781	-122.6255
Onset	MA	41.746	-70.6683
Onslow	IA	42.1069	-91.0151
Onsted	MI	42.0061	-84.1893
Ontario	CA	34.0376	-117.6044
Ontario	IN	41.6992	-85.3847
Ontario	NY	43.218	-77.2806
Ontario	OH	40.7682	-82.6148
Ontario	OR	44.025	-116.9788
Ontario	WI	43.7219	-90.5932
Onton	KY	37.5614	-87.4393
Ontonagon	MI	46.8663	-89.3124
Onward	IN	40.6947	-86.1948
Onycha	AL	31.2257	-86.276
Onyx	CA	35.6702	-118.2272
Oolitic	IN	38.8936	-86.5254
Oologah	OK	36.4438	-95.7089
Ooltewah	TN	35.0723	-85.0545
Oostburg	WI	43.6241	-87.7881
Opa-locka	FL	25.9	-80.2552
Opal	VA	38.6157	-77.8098
Opal	WY	41.7681	-110.3241
Opdyke	IL	38.2582	-88.7898
Opdyke West	TX	33.5927	-102.3006
Opelika	AL	32.6607	-85.3789
Opelousas	LA	30.5249	-92.0817
Opheim	MT	48.8571	-106.4084
Ophiem	IL	41.2538	-90.3827
Ophir	CO	37.8568	-107.8312
Ophir	UT	40.3701	-112.256
Opolis	KS	37.3483	-94.6244
Opp	AL	31.2844	-86.2574
Oppelo	AR	35.1006	-92.7736
Optima	OK	36.7613	-101.3492
Oquawka	IL	40.9375	-90.9495
Ora	IN	41.1766	-86.5552
Oracle	AZ	32.6084	-110.7823
Oradell	NJ	40.9567	-74.0329
Oral	SD	43.4065	-103.2616
Oran	MO	37.0855	-89.6534
Orange	CA	33.787	-117.8613
Orange	CT	41.285	-73.0246
Orange	FL	28.9373	-81.2833
Orange	IA	43.0018	-96.0553
Orange	MA	42.6054	-72.2921
Orange	OH	41.4426	-81.4717
Orange	TX	30.1235	-93.7545
Orange	VA	38.2478	-78.1132
Orange Beach	AL	30.294	-87.5954
Orange Blossom	CA	37.8147	-120.6873
Orange Cove	CA	36.6211	-119.3187
Orange Grove	TX	27.9562	-97.9386
Orange Grove Mobile Manor	AZ	32.5985	-114.6606
Orange Lake	NY	41.5364	-74.0982
Orange Park	FL	30.1709	-81.7047
Orangeburg	NY	41.0487	-73.9408
Orangeburg	SC	33.4936	-80.8669
Orangetree	FL	26.2929	-81.5759
Orangevale	CA	38.6894	-121.2231
Orangeville	IL	42.4658	-89.6469
Orangeville	OH	41.344	-80.5242
Orangeville	PA	41.077	-76.4135
Orangeville	UT	39.2308	-111.0592
Orason	TX	26.0743	-97.4458
Orbisonia	PA	40.2429	-77.893
Orchard	CO	38.8181	-107.9673
Orchard	IA	43.2275	-92.7759
Orchard	NE	42.3365	-98.2409
Orchard	TX	29.6029	-95.9688
Orchard Grass Hills	KY	38.3217	-85.5232
Orchard Hill	GA	33.1852	-84.212
Orchard Hills	PA	40.5816	-79.5453
Orchard Homes	MT	46.8542	-114.0768
Orchard Lake	MI	42.5894	-83.3713
Orchard Mesa	CO	39.0374	-108.5228
Orchard Park	NY	42.7622	-78.7414
Orchards	WA	45.689	-122.5306
Orchid	FL	27.7719	-80.4245
Orchidlands Estates	HI	19.557	-155.0142
Orcutt	CA	34.8692	-120.4217
Ord	NE	41.6028	-98.9193
Orderville	UT	37.254	-112.6574
Ordway	CO	38.2209	-103.7567
Ore	TX	32.8009	-94.7187
Ore Hill	PA	40.2923	-78.4033
Oreana	IL	39.9378	-88.8685
Orebank	TN	36.556	-82.4641
Oregon	IL	42.0127	-89.3358
Oregon	MO	39.9861	-95.1433
Oregon	OH	41.656	-83.4383
Oregon	OR	45.3413	-122.5923
Oregon	WI	42.9252	-89.3891
Oregon Shores	OR	42.538	-121.9207
Oreland	PA	40.115	-75.1804
Orem	UT	40.2981	-111.6994
Oreminea	PA	40.4034	-78.2546
Orestes	IN	40.2716	-85.725
Oretta	LA	30.5289	-93.4391
Orfordville	WI	42.6294	-89.2573
Organ	NM	32.4251	-106.6024
Orick	CA	41.2902	-124.0703
Orient	IA	41.2032	-94.4173
Orient	IL	37.9176	-88.9783
Orient	NY	41.1489	-72.2494
Orient	OH	39.8067	-83.1518
Orient	OR	45.4694	-122.355
Orient	SD	44.9017	-99.0887
Orient	WA	48.8638	-118.2059
Oriental	NC	35.0309	-76.6808
Orin	WY	42.6517	-105.1778
Orinda	CA	37.8816	-122.1686
Oriole Beach	FL	30.3725	-87.1005
Orion	IL	41.3515	-90.3763
Oriska	ND	46.9311	-97.7905
Oriskany	NY	43.1568	-75.3335
Oriskany Falls	NY	42.938	-75.4636
Orkney Springs	VA	38.7944	-78.8161
Orland	CA	39.7461	-122.1855
Orland	IN	41.7305	-85.1722
Orland Colony	SD	43.8216	-97.199
Orland Hills	IL	41.5907	-87.8421
Orland Park	IL	41.6081	-87.8593
Orlando	FL	28.4087	-81.2548
Orlando	OK	36.1484	-97.3748
Orleans	IA	43.4527	-95.0859
Orleans	IN	38.6611	-86.4517
Orleans	MA	41.7878	-70.0015
Orleans	NE	40.1317	-99.4551
Orleans	VT	44.8088	-72.1995
Orlinda	TN	36.5938	-86.7016
Orlovista	FL	28.5441	-81.4629
Orme	TN	35.0147	-85.8048
Ormond Beach	FL	29.2933	-81.1014
Ormond-by-the-Sea	FL	29.3433	-81.0686
Ormsby	MN	43.8504	-94.6986
Oro Valley	AZ	32.4207	-110.977
Orocovis	PR	18.2259	-66.3902
Orofino	ID	46.4849	-116.253
Orogrande	NM	32.3893	-106.1085
Orono	ME	44.8783	-68.6881
Orono	MN	44.961	-93.5877
Oronoco	MN	44.1584	-92.5392
Oronogo	MO	37.1917	-94.4639
Oronoque	CT	41.2592	-73.1106
Orosi	CA	36.5433	-119.2914
Orovada	NV	41.5492	-117.8236
Oroville	CA	39.4954	-121.5601
Oroville	WA	48.947	-119.43
Oroville East	CA	39.4936	-121.4838
Orr	MN	48.0576	-92.8236
Orrick	MO	39.2136	-94.1262
Orrin	ND	48.0909	-100.1671
Orrstown	PA	40.0588	-77.6082
Orrtanna	PA	39.8441	-77.3605
Orrum	NC	34.4667	-79.0089
Orrville	AL	32.3068	-87.2454
Orrville	OH	40.8483	-81.7769
Orting	WA	47.0969	-122.2117
Ortley	SD	45.3349	-97.2049
Ortonville	MI	42.8481	-83.438
Ortonville	MN	45.3024	-96.4422
Orviston	PA	41.1073	-77.7534
Orwell	OH	41.536	-80.8592
Orwigsburg	PA	40.6542	-76.104
Orwin	PA	40.5839	-76.5314
Osage	IA	43.2827	-92.8113
Osage	KS	38.6341	-95.821
Osage	MN	46.9284	-95.2631
Osage	OK	36.2957	-96.4172
Osage	WV	39.6593	-80.0069
Osage	WY	43.9848	-104.4346
Osage Beach	MO	38.1362	-92.647
Osaka	VA	36.9515	-82.8144
Osakis	MN	45.8654	-95.1531
Osawatomie	KS	38.4999	-94.9459
Osborn	MO	39.7499	-94.3569
Osborne	KS	39.4405	-98.6995
Osburn	ID	47.5057	-116.0007
Oscarville	AK	60.7234	-161.7882
Osceola	AR	35.6942	-89.9934
Osceola	IA	41.0297	-93.7853
Osceola	IN	41.6657	-86.0787
Osceola	MO	38.046	-93.6941
Osceola	NE	41.1785	-97.55
Osceola	WI	45.3193	-92.6959
Osceola Mills	PA	40.8525	-78.2698
Osco	IL	41.3466	-90.2828
Oscoda	MI	44.4241	-83.3322
Osgood	IN	39.1286	-85.2926
Osgood	MO	40.1973	-93.3505
Osgood	OH	40.3395	-84.4961
Oshkosh	NE	41.408	-102.3452
Oshkosh	WI	44.0232	-88.5623
Osino	NV	40.9409	-115.6608
Oskaloosa	IA	41.2922	-92.6409
Oskaloosa	KS	39.216	-95.3147
Oslo	MN	48.1956	-97.1314
Osmond	NE	42.3582	-97.5991
Osmond	WY	42.6777	-110.9408
Osnabrock	ND	48.6702	-98.1494
Oso	WA	48.2838	-121.9162
Osprey	FL	27.1904	-82.4757
Osseo	MN	45.1179	-93.3992
Osseo	WI	44.5798	-91.2138
Ossian	IA	43.147	-91.7646
Ossian	IN	40.8769	-85.1687
Ossineke	MI	44.9083	-83.432
Ossining	NY	41.1535	-73.8706
Ossipee	NC	36.1663	-79.5169
Ossun	LA	30.2834	-92.107
Osterdock	IA	42.7313	-91.1587
Ostrander	MN	43.6137	-92.4263
Ostrander	OH	40.269	-83.2074
Oswayo	PA	41.9209	-78.021
Oswego	IL	41.6832	-88.3388
Oswego	IN	41.3224	-85.7871
Oswego	KS	37.1676	-95.1121
Oswego	NY	43.4581	-76.5037
Oswego	SC	34.0056	-80.2861
Osyka	MS	31.0073	-90.4711
Otego	NY	42.3928	-75.1801
Othello	NJ	39.41	-75.342
Othello	WA	46.8221	-119.1658
Otho	IA	42.4222	-94.1494
Otis	CO	40.1501	-102.9621
Otis	KS	38.5348	-99.0535
Otis Orchards-East Farms	WA	47.7049	-117.0851
Otisco	IN	38.5426	-85.6658
Otisville	MI	43.1653	-83.5253
Otisville	NY	41.4714	-74.5397
Oto	IA	42.2822	-95.8946
Otoe	NE	40.7241	-96.1206
Otranto	IA	43.4609	-92.9863
Otsego	MI	42.458	-85.6986
Otsego	MN	45.2643	-93.6207
Ottawa	IL	41.354	-88.8234
Ottawa	KS	38.6001	-95.2628
Ottawa	OH	41.0198	-84.0353
Ottawa Hills	OH	41.6671	-83.6398
Otter Creek	FL	29.3233	-82.7751
Otter Lake	IN	41.6381	-85.1715
Otter Lake	MI	43.2134	-83.4593
Otter Lake	NY	43.5927	-75.1174
Otterbein	IN	40.4882	-87.0878
Ottertail	MN	46.4316	-95.5712
Otterville	IL	39.0508	-90.3984
Otterville	MO	38.7029	-93.0028
Ottosen	IA	42.8977	-94.376
Ottoville	OH	40.9342	-84.3387
Ottumwa	IA	41.0223	-92.4233
Otway	OH	38.8649	-83.1882
Otwell	IN	38.4562	-87.096
Our	AL	32.8422	-85.967
Ouray	CO	38.0275	-107.6733
Outlook	MT	48.8888	-104.7849
Outlook	WA	46.3312	-120.0928
Ouzinkie	AK	57.9247	-152.4624
Oval	PA	41.1522	-77.1745
Ovando	MT	47.0229	-113.1817
Overbrook	KS	38.7794	-95.557
Overland	MO	38.6959	-90.3683
Overland	NE	41.0802	-97.9789
Overland Park	KS	38.889	-94.6906
Overlea	MD	39.3641	-76.5175
Overly	ND	48.6811	-100.151
Overton	NE	40.7406	-99.5374
Overton	TX	32.2756	-94.9725
Ovett	MS	31.4886	-89.0253
Ovid	CO	40.9608	-102.3883
Ovid	MI	43.0031	-84.3759
Ovid	NY	42.6756	-76.8229
Oviedo	FL	28.6619	-81.1871
Ovilla	TX	32.5413	-96.8835
Owaneco	IL	39.4814	-89.1949
Owasa	IA	42.4319	-93.2047
Owasso	OK	36.2872	-95.8354
Owatonna	MN	44.0919	-93.2317
Owego	NY	42.1046	-76.2622
Owen	WI	44.9491	-90.5611
Owendale	MI	43.7274	-83.2671
Owens Cross Roads	AL	34.5855	-86.455
Owensboro	KY	37.7571	-87.1167
Owensburg	IN	38.9241	-86.7434
Owensville	IN	38.2719	-87.6918
Owensville	MO	38.3484	-91.4974
Owensville	OH	39.1208	-84.1361
Owenton	KY	38.539	-84.8392
Owings	MD	38.7119	-76.6037
Owings Mills	MD	39.4105	-76.7894
Owingsville	KY	38.1366	-83.7554
Owl Creek	WY	43.7819	-108.5678
Owl Ranch	TX	27.8927	-98.0934
Owosso	MI	42.9953	-84.1758
Owyhee	NV	41.928	-116.2122
Oxbow	ND	46.6647	-96.8208
Oxbow	NY	44.2884	-75.6264
Oxbow Estates	AZ	34.1803	-111.343
Oxford	AL	33.5964	-85.8682
Oxford	AR	36.209	-91.9183
Oxford	GA	33.6284	-83.8723
Oxford	IA	41.7228	-91.7911
Oxford	ID	42.2598	-112.0179
Oxford	IN	40.5215	-87.2482
Oxford	KS	37.2737	-97.1693
Oxford	MA	42.1159	-71.8701
Oxford	MD	38.6874	-76.1682
Oxford	ME	44.1449	-70.5239
Oxford	MI	42.8214	-83.2535
Oxford	MS	34.3513	-89.537
Oxford	NC	36.3217	-78.5865
Oxford	NE	40.253	-99.6322
Oxford	NJ	40.8049	-74.9973
Oxford	NY	42.4412	-75.5959
Oxford	OH	39.5056	-84.7443
Oxford	PA	39.7856	-75.9797
Oxford	WI	43.7804	-89.5636
Oxford Junction	IA	41.9837	-90.9543
Oxly	MO	36.6025	-90.679
Oxnard	CA	34.1994	-119.2075
Oxoboxo River	CT	41.4449	-72.1269
Oxon Hill	MD	38.7888	-76.9719
Oxville	IL	39.7054	-90.5604
Oyehut	WA	47.0226	-124.1652
Oyens	IA	42.8198	-96.058
Oyster Bay	NY	40.8681	-73.5311
Oyster Bay Cove	NY	40.8605	-73.5054
Oyster Creek	TX	28.9981	-95.3293
Ozan	AR	33.8466	-93.7208
Ozark	AL	31.4516	-85.645
Ozark	AR	35.5019	-93.8484
Ozark	MO	37.0336	-93.218
Ozark Acres	AR	36.2999	-91.3871
Ozawkie	KS	39.2353	-95.4658
Ozona	TX	30.7074	-101.2061
Ozone	AR	35.6385	-93.4473
Ozora	MO	37.8627	-90.0505
Paa-Ko	NM	35.1998	-106.3337
Paac Ciinak	WI	44.858	-89.1551
Paauilo	HI	20.0349	-155.3736
Pabellones	PR	18.4412	-66.2156
Pablo	MT	47.6043	-114.1057
Pablo Pena	TX	26.3037	-98.6405
Pace	FL	30.6167	-87.1647
Pace	MS	33.7922	-90.8591
Pacheco	CA	37.9879	-122.0698
Pachuta	MS	32.0441	-88.8844
Pacific	MO	38.4814	-90.7507
Pacific	OR	45.2053	-123.9542
Pacific	WA	47.262	-122.2524
Pacific Beach	WA	47.2141	-124.1969
Pacific Grove	CA	36.6226	-121.9264
Pacific Junction	IA	41.018	-95.7995
Pacifica	CA	37.6066	-122.4772
Packanack Lake	NJ	40.9385	-74.2558
Packwaukee	WI	43.7653	-89.4598
Packwood	IA	41.1327	-92.0825
Packwood	WA	46.6085	-121.6703
Pacolet	SC	34.9054	-81.7637
Paddock Lake	WI	42.5705	-88.1068
Paden	MS	34.6603	-88.2605
Paden	OK	35.5084	-96.5671
Paden	WV	39.603	-80.9354
Paderborn	IL	38.3594	-90.0469
Padre Ranchitos	AZ	32.6496	-114.6416
Padroni	CO	40.7818	-103.1733
Paducah	KY	37.0709	-88.6445
Paducah	TX	34.014	-100.3037
Page	AZ	36.9418	-111.5133
Page	ND	47.1592	-97.5681
Page	NE	42.4	-98.4177
Page	WV	38.0524	-81.273
Page Park	FL	26.5782	-81.8614
Pagedale	MO	38.6802	-90.3081
Pageland	SC	34.7701	-80.3857
Pageton	WV	37.3627	-81.4631
Pagosa Springs	CO	37.2634	-107.0036
Paguate	NM	35.1564	-107.4007
Pahala	HI	19.1992	-155.4773
Pahoa	HI	19.496	-154.9453
Pahokee	FL	26.8202	-80.662
Pahrump	NV	36.224	-115.9967
Paia	HI	20.9093	-156.3693
Paige	TX	30.2129	-97.1258
Paincourtville	LA	29.9886	-91.0554
Painesdale	MI	47.0434	-88.6715
Painesville	OH	41.7216	-81.2584
Paint	PA	40.2421	-78.8501
Paint Rock	AL	34.6609	-86.334
Paint Rock	TX	31.5101	-99.9253
Painted Hills	IN	39.3982	-86.3492
Painted Post	NY	42.1638	-77.0924
Painter	VA	37.5852	-75.7838
Paintsville	KY	37.8203	-82.806
Paisano Park	TX	28.0951	-97.8592
Paisley	FL	28.9793	-81.5322
Paisley	OR	42.6925	-120.5453
Pajarito Mesa	NM	34.9796	-106.7805
Pajaro	CA	36.9017	-121.7417
Pajaro Dunes	CA	36.8682	-121.8057
Pajonal	PR	18.3847	-66.556
Pakala	HI	21.951	-159.6391
Pala	CA	33.3639	-117.0678
Palacios	TX	28.7131	-96.2279
Palatine	IL	42.1165	-88.0444
Palatine Bridge	NY	42.9158	-74.5775
Palatka	FL	29.6449	-81.6767
Palco	KS	39.2532	-99.5635
Palenville	NY	42.1857	-74.029
Palermo	CA	39.4307	-121.5229
Palermo	ND	48.3384	-102.2289
Palermo	NJ	39.2336	-74.6858
Palestine	AR	34.9703	-90.9082
Palestine	IL	39.0016	-87.6126
Palestine	IN	41.1748	-85.9456
Palestine	OH	40.0502	-84.7443
Palestine	TX	31.7545	-95.647
Palisade	CO	39.1079	-108.3573
Palisade	MN	46.7127	-93.4893
Palisade	NE	40.3484	-101.1075
Palisades	TX	35.0589	-101.8005
Palisades Park	NJ	40.847	-73.9971
Palm	FL	27.1778	-80.2855
Palm Bay	FL	27.9649	-80.6583
Palm Beach	FL	26.6948	-80.0419
Palm Beach Gardens	FL	26.8488	-80.1671
Palm Beach Shores	FL	26.7774	-80.0344
Palm Coast	FL	29.5368	-81.2426
Palm Desert	CA	33.7376	-116.3641
Palm Harbor	FL	28.0848	-82.7576
Palm River-Clair Mel	FL	27.9245	-82.3794
Palm Shores	FL	28.1918	-80.6593
Palm Springs	CA	33.8034	-116.5383
Palm Springs	FL	26.6358	-80.0984
Palm Springs North	FL	25.9343	-80.331
Palm Valley	FL	30.2005	-81.391
Palm Valley	TX	26.2044	-97.7543
Palma Sola	PR	18.3239	-65.8715
Palmarejo	PR	18.3148	-66.2923
Palmas	PR	17.9884	-66.0251
Palmas del Mar	PR	18.0909	-65.8016
Palmdale	CA	34.591	-118.1054
Palmdale	PA	40.296	-76.6236
Palmer	AK	61.5972	-149.1147
Palmer	IA	42.6301	-94.5985
Palmer	IL	39.4587	-89.4079
Palmer	KS	39.6329	-97.1404
Palmer	MA	42.1889	-72.3065
Palmer	MI	46.4436	-87.5817
Palmer	NE	41.2225	-98.2598
Palmer	PR	18.3704	-65.7734
Palmer	TN	35.3576	-85.5656
Palmer	TX	32.4251	-96.6671
Palmer Heights	PA	40.6891	-75.2676
Palmer Lake	CO	39.1158	-104.9092
Palmer Ranch	FL	27.2234	-82.4613
Palmersville	TN	36.4084	-88.5842
Palmerton	PA	40.8041	-75.6171
Palmetto	FL	27.5251	-82.575
Palmetto	GA	33.536	-84.6738
Palmetto	LA	30.7177	-91.9091
Palmetto Bay	FL	25.6217	-80.3189
Palmetto Estates	FL	25.6227	-80.3606
Palmhurst	TX	26.2583	-98.2953
Palmona Park	FL	26.6894	-81.8944
Palmview	TX	26.2319	-98.3816
Palmview South	TX	26.2083	-98.3779
Palmyra	IL	39.4345	-89.9959
Palmyra	IN	38.4084	-86.1091
Palmyra	MO	39.7978	-91.5265
Palmyra	NE	40.7057	-96.3921
Palmyra	NJ	40.0026	-75.0353
Palmyra	NY	43.0609	-77.2297
Palmyra	PA	40.31	-76.5948
Palmyra	UT	40.1342	-111.693
Palmyra	VA	37.8664	-78.2576
Palmyra	WI	42.8812	-88.5981
Palo	IA	42.0642	-91.7993
Palo	MI	43.1106	-84.9861
Palo Alto	CA	37.3965	-122.1431
Palo Alto	PA	40.6861	-76.1699
Palo Blanco	TX	26.3876	-98.9024
Palo Cedro	CA	40.5662	-122.2428
Palo Pinto	TX	32.7736	-98.302
Palo Seco	PR	18.0093	-65.937
Palo Verde	CA	33.4278	-114.7271
Paloma	CA	38.2606	-120.7644
Paloma	IL	40.0237	-91.1986
Paloma Creek	TX	33.2253	-96.937
Paloma Creek South	TX	33.21	-96.9327
Palomas	PR	18.2353	-66.2534
Palominas	AZ	31.3876	-110.1151
Palos Heights	IL	41.6634	-87.796
Palos Hills	IL	41.7007	-87.8253
Palos Park	IL	41.6662	-87.8296
Palos Verdes Estates	CA	33.7743	-118.4258
Palouse	WA	46.9103	-117.0752
Pamelia Center	NY	44.0356	-75.9033
Pampa	TX	35.5479	-100.965
Pamplico	SC	33.995	-79.5706
Pamplin	VA	37.2663	-78.6837
Pana	IL	39.3946	-89.0908
Panaca	NV	37.7881	-114.4005
Panacea	FL	30.0264	-84.3926
Panama	FL	30.1663	-85.6702
Panama	IA	41.7262	-95.4754
Panama	IL	39.0293	-89.5244
Panama	NE	40.5998	-96.5112
Panama	NY	42.0686	-79.4872
Panama	OK	35.1712	-94.6684
Panama City Beach	FL	30.2332	-85.8771
Pancoastburg	OH	39.6239	-83.265
Pandora	OH	40.9452	-83.954
Pangburn	AR	35.4261	-91.8394
Panguitch	UT	37.8228	-112.4341
Panhandle	TX	35.3463	-101.3805
Panola	AL	32.9468	-88.2623
Panola	IL	40.7828	-89.0202
Panola	OK	34.9221	-95.2087
Panora	IA	41.6911	-94.3639
Panorama	TX	30.3826	-95.4934
Panorama Heights	CA	35.8068	-118.6271
Panorama Park	IA	41.5557	-90.4538
Pantego	NC	35.5874	-76.6594
Pantego	TX	32.7149	-97.1539
Panther	KY	37.6395	-87.2283
Panther Burn	MS	33.0658	-90.8726
Panther Valley	NJ	40.9095	-74.842
Panthersville	GA	33.7083	-84.2745
Pantops	VA	38.0326	-78.4448
Paola	KS	38.5789	-94.8604
Paoli	CO	40.6128	-102.4718
Paoli	IN	38.5567	-86.4704
Paoli	OK	34.827	-97.2623
Paoli	PA	40.042	-75.4903
Paonia	CO	38.8698	-107.5921
Papaikou	HI	19.7923	-155.0922
Papillion	NE	41.1434	-96.0781
Papineau	IL	40.9677	-87.7163
Parachute	CO	39.4468	-108.0521
Paradis	LA	29.8665	-90.44
Paradise	CA	39.7542	-121.6064
Paradise	KS	39.1145	-98.9184
Paradise	MO	39.4289	-94.5128
Paradise	MT	47.3849	-114.7953
Paradise	NV	36.0871	-115.1355
Paradise	PA	40.0062	-76.1223
Paradise	TX	33.1498	-97.6886
Paradise	UT	41.5682	-111.8333
Paradise Heights	FL	28.6238	-81.5438
Paradise Hill	OK	35.6073	-95.0731
Paradise Hills	NM	35.1981	-106.7024
Paradise Park	CA	37.0063	-122.0424
Paradise Valley	AZ	33.5522	-111.9613
Paradise Valley	NV	41.4844	-117.547
Paragon	IN	39.395	-86.5628
Paragon Estates	CO	39.9808	-105.1852
Paragonah	UT	37.8854	-112.7711
Paragould	AR	36.0523	-90.5105
Paraje	NM	35.0444	-107.4682
Paramount	CA	33.8989	-118.1666
Paramount-Long Meadow	MD	39.6798	-77.6921
Paramus	NJ	40.9473	-74.0702
Parc	NY	44.6638	-73.4529
Parcelas La Milagrosa	PR	18.1715	-66.1868
Parcelas Mandry	PR	18.081	-66.5627
Parcelas Nuevas	PR	18.14	-66.1702
Parcelas Peñuelas	PR	18.009	-66.3534
Parcelas Viejas Borinquen	PR	18.1739	-66.0406
Parcelas de Navarro	PR	18.2301	-66.0042
Parchment	MI	42.3275	-85.5653
Parcoal	WV	38.4605	-80.3732
Pardeesville	PA	41.0006	-75.9681
Pardeeville	WI	43.5373	-89.3026
Paris	AR	35.2908	-93.7342
Paris	ID	42.228	-111.4024
Paris	IL	39.6151	-87.6891
Paris	KY	38.2002	-84.2727
Paris	MI	43.7821	-85.5075
Paris	MO	39.473	-92.0085
Paris	MS	34.1748	-89.4518
Paris	PA	40.4104	-80.5067
Paris	TN	36.2927	-88.3081
Paris	TX	33.6689	-95.5466
Paris	VA	39.0013	-77.9501
Paris Crossing	IN	38.8311	-85.6467
Parish	NY	43.4058	-76.1264
Parishville	NY	44.6297	-74.7927
Park	IL	42.3537	-87.8924
Park	KS	37.8084	-97.3253
Park	KY	37.0935	-86.0481
Park	MT	45.6309	-108.9253
Park	TN	35.0779	-86.5841
Park	UT	40.6573	-111.4938
Park Center	CO	38.4852	-105.2261
Park Crest	PA	40.8194	-76.0616
Park Falls	WI	45.9363	-90.4443
Park Forest	IL	41.4817	-87.6868
Park Forest	PA	40.7996	-77.9084
Park Hill	OK	35.8344	-94.9721
Park Hills	KY	39.0671	-84.5327
Park Hills	MO	37.817	-90.4999
Park Layne	OH	39.8881	-84.0394
Park Place	PA	40.838	-76.0992
Park Rapids	MN	46.9164	-95.0579
Park Ridge	IL	42.0118	-87.8434
Park Ridge	NJ	41.0362	-74.0443
Park Ridge	WI	44.52	-89.5463
Park River	ND	48.3911	-97.7427
Park View	IA	41.6943	-90.539
Parkdale	AR	33.1212	-91.5464
Parkdale	MI	44.272	-86.2805
Parkdale	MO	38.481	-90.5271
Parkdale	OR	45.513	-121.5921
Parker	AZ	34.034	-114.2281
Parker	CO	39.5059	-104.7758
Parker	FL	30.1284	-85.6002
Parker	ID	43.9584	-111.7592
Parker	IN	40.1898	-85.2037
Parker	KS	38.3286	-94.9892
Parker	PA	41.0906	-79.6846
Parker	SC	34.85	-82.453
Parker	SD	43.3978	-97.1334
Parker	TX	33.0631	-96.6252
Parker	WA	46.5022	-120.4668
Parker School	MT	48.2468	-109.7342
Parker Strip	AZ	34.2707	-114.1297
Parker's Crossroads	TN	35.7894	-88.3906
Parkerfield	KS	37.0678	-96.9956
Parkers Prairie	MN	46.1528	-95.3283
Parkers Settlement	IN	38.044	-87.7147
Parkersburg	IA	42.5739	-92.7785
Parkersburg	IL	38.5891	-88.0568
Parkersburg	WV	39.2613	-81.5434
Parkerville	KS	38.7633	-96.6609
Parkesburg	PA	39.9601	-75.9162
Parkhill	PA	40.3593	-78.8728
Parkin	AR	35.2612	-90.5535
Parkland	FL	26.3214	-80.2543
Parkland	PA	40.1596	-74.9316
Parkland	WA	47.1415	-122.4378
Parklawn	CA	37.6071	-120.9804
Parkline	ID	47.3385	-116.694
Parkman	OH	41.3722	-81.055
Parkman	WY	44.9571	-107.3135
Parks	AZ	35.2852	-111.9672
Parks	LA	30.2178	-91.8276
Parks	NE	40.0436	-101.7251
Parksdale	CA	36.9465	-120.0212
Parkside	PA	39.8674	-75.378
Parksley	VA	37.7863	-75.6539
Parkston	SD	43.3929	-97.9864
Parksville	SC	33.7866	-82.2174
Parkton	NC	34.9028	-79.0113
Parkville	MD	39.3832	-76.5519
Parkville	MO	39.2144	-94.7043
Parkville	PA	39.7859	-76.9685
Parkway	CA	38.4993	-121.452
Parkway	KY	38.2113	-85.7381
Parkway	MO	38.3355	-90.9682
Parkwood	CA	36.9293	-120.0481
Parkwood	WA	47.5252	-122.6044
Parlier	CA	36.609	-119.5436
Parma	ID	43.7863	-116.9425
Parma	MI	42.2654	-84.549
Parma	MO	36.6111	-89.8181
Parma	OH	41.3836	-81.7286
Parma Heights	OH	41.3834	-81.7613
Parmele	NC	35.8181	-77.3143
Parmelee	SD	43.3337	-101.043
Parnell	IA	41.5837	-92.0044
Parnell	MO	40.4384	-94.6223
Parole	MD	38.9879	-76.5527
Parowan	UT	37.8326	-112.8296
Parral	OH	40.5609	-81.4951
Parrish	AL	33.7323	-87.2801
Parrott	GA	31.8944	-84.5117
Parrott	VA	37.2141	-80.6318
Parrottsville	TN	36.0082	-83.0915
Parryville	PA	40.8224	-75.6706
Parshall	CO	40.0556	-106.176
Parshall	ND	47.9595	-102.1338
Parsippany	NJ	40.8641	-74.4124
Parsons	KS	37.334	-95.265
Parsons	TN	35.6512	-88.1231
Parsons	WV	39.0945	-79.6785
Parsonsburg	MD	38.3917	-75.4796
Partridge	KS	37.9669	-98.0923
Pasadena	CA	34.1606	-118.138
Pasadena	MD	39.1557	-76.5598
Pasadena	TX	29.655	-95.1511
Pasadena Hills	FL	28.2795	-82.2413
Pasadena Hills	MO	38.7083	-90.2921
Pasadena Park	MO	38.711	-90.2974
Pasatiempo	CA	37.0033	-122.0265
Pascagoula	MS	30.3601	-88.5563
Pasco	WA	46.2661	-119.1214
Pascoag	RI	41.9538	-71.7044
Pascola	MO	36.2673	-89.8258
Paskenta	CA	39.8833	-122.5458
Pass Christian	MS	30.318	-89.2391
Passaic	MO	38.3216	-94.349
Passaic	NJ	40.8576	-74.1291
Passapatanzy	VA	38.2946	-77.3322
Pastoria	VA	37.745	-75.6358
Pastos	PR	18.1193	-66.2601
Pastura	NM	34.7851	-104.9421
Patagonia	AZ	31.5447	-110.7455
Pataha	WA	46.4727	-117.5443
Pataskala	OH	40.0198	-82.7199
Patch Grove	WI	42.9403	-90.9723
Patchogue	NY	40.7637	-73.0198
Pateros	WA	48.0531	-119.9003
Paterson	NJ	40.9148	-74.1628
Pathfork	KY	36.7622	-83.4743
Patillas	PR	18.0069	-66.0135
Patmos	AR	33.5114	-93.567
Patoka	IL	38.7541	-89.0958
Patoka	IN	38.3963	-87.5942
Paton	IA	42.1644	-94.255
Patrick	SC	34.5753	-80.0447
Patrick AFB	FL	28.2322	-80.6099
Patrick Springs	VA	36.6343	-80.1985
Patricksburg	IN	39.3121	-86.9543
Patriot	IN	38.8352	-84.8303
Patten	ME	46.0043	-68.4428
Patterson	AR	35.259	-91.235
Patterson	CA	37.4759	-121.1539
Patterson	GA	31.3849	-82.1354
Patterson	IA	41.3484	-93.8776
Patterson	LA	29.6909	-91.3095
Patterson	OH	40.7822	-83.5261
Patterson Heights	PA	40.7386	-80.3261
Patterson Springs	NC	35.2328	-81.5161
Patterson Tract	CA	36.3795	-119.2956
Pattison	MS	31.8908	-90.8839
Pattison	TX	29.8184	-95.9764
Patton	CA	40.1407	-120.1781
Patton	PA	40.6324	-78.6499
Patton	TX	30.1964	-95.1651
Pattonsburg	MO	40.0688	-94.1088
Paukaa	HI	19.7644	-155.0919
Paul	ID	42.6043	-113.7848
Paul Smiths	NY	44.4334	-74.2508
Paulden	AZ	34.8897	-112.4937
Paulding	OH	41.1427	-84.5827
Paulina	LA	30.037	-90.722
Pauline	SC	34.8343	-81.8663
Paullina	IA	42.9799	-95.6834
Pauls Valley	OK	34.7102	-97.224
Paulsboro	NJ	39.84	-75.24
Pavilion	NY	42.8823	-78.0219
Pavillion	WY	43.244	-108.689
Pavo	GA	30.9594	-83.7393
Paw Paw	IL	41.6882	-88.9798
Paw Paw	MI	42.2142	-85.8922
Paw Paw	WV	39.5314	-78.4553
Paw Paw Lake	MI	42.2114	-86.2756
Pawcatuck	CT	41.3739	-71.8564
Pawhuska	OK	36.6691	-96.3312
Pawlet	VT	43.339	-73.1684
Pawleys Island	SC	33.4281	-79.125
Pawling	NY	41.5636	-73.5993
Pawnee	IL	39.5937	-89.5846
Pawnee	NE	40.1106	-96.1531
Pawnee	OK	36.3515	-96.8005
Pawnee	TX	28.6483	-98.0083
Pawnee Rock	KS	38.2649	-98.9823
Pawtucket	RI	41.8748	-71.3733
Pax	WV	37.9099	-81.2648
Paxico	KS	39.0689	-96.167
Paxson	AK	62.9757	-145.7576
Paxtang	PA	40.2623	-76.8342
Paxton	CA	40.0336	-121.0026
Paxton	FL	30.9726	-86.3118
Paxton	IL	40.4563	-88.1034
Paxton	IN	39.0217	-87.3885
Paxton	NE	41.1234	-101.352
Paxtonia	PA	40.3166	-76.7885
Paxtonville	PA	40.7746	-77.0762
Paxville	SC	33.739	-80.3586
Payette	ID	44.0801	-116.9269
Payne	OH	41.0798	-84.7272
Payne Gap	KY	37.1477	-82.6711
Payne Springs	TX	32.2803	-96.0744
Paynes Creek	CA	40.3419	-121.925
Paynesville	MN	45.3785	-94.7216
Paynesville	MO	39.2625	-90.9003
Payneway	AR	35.5457	-90.5123
Payson	AZ	34.2438	-111.319
Payson	IL	39.8169	-91.2443
Payson	UT	40.0359	-111.7388
Pe Ell	WA	46.5713	-123.2983
Pea Ridge	AL	33.1338	-86.9379
Pea Ridge	AR	36.4528	-94.1259
Pea Ridge	FL	30.5991	-87.0997
Pea Ridge	WV	38.4189	-82.3211
Peabody	KS	38.1683	-97.1043
Peabody	MA	42.5343	-70.9694
Peaceful	MO	38.467	-90.5428
Peaceful Valley	WA	48.951	-122.1483
Peach Creek	WV	37.8775	-81.9783
Peach Lake	NY	41.3705	-73.5769
Peach Orchard	AR	36.2812	-90.6608
Peach Springs	AZ	35.5314	-113.432
Peacham	VT	44.3296	-72.1725
Peachland	NC	34.9931	-80.266
Peachtree	GA	33.3919	-84.5707
Peachtree Corners	GA	33.9671	-84.2323
Peak	SC	34.2363	-81.3288
Peak Place	NM	35.7912	-105.9432
Peapack and Gladstone	NJ	40.7158	-74.6541
Pearcy	AR	34.4355	-93.2882
Pearisburg	VA	37.3287	-80.7273
Pearl	HI	21.4026	-157.9569
Pearl	IL	39.4627	-90.6197
Pearl	MS	32.2725	-90.0918
Pearl Beach	MI	42.6316	-82.5864
Pearl Creek Colony	SD	44.326	-97.9184
Pearl River	LA	30.3714	-89.7504
Pearl River	MS	32.7969	-89.2409
Pearl River	NY	41.0616	-74.0078
Pearland	TX	29.5557	-95.323
Pearlington	MS	30.2508	-89.6048
Pearsall	TX	28.8929	-99.0972
Pearson	GA	31.2972	-82.854
Pearsonville	CA	35.8229	-117.8782
Pease	MN	45.7008	-93.6487
Peaster	TX	32.8533	-97.8722
Peavine	OK	35.9003	-94.6066
Pebble Creek	FL	28.1602	-82.3424
Pecan Acres	TX	32.9679	-97.479
Pecan Gap	TX	33.439	-95.8531
Pecan Grove	TX	29.6236	-95.7319
Pecan Hill	TX	32.4907	-96.7813
Pecan Park	NM	32.2704	-107.674
Pecan Plantation	TX	32.3637	-97.6537
Pecatonica	IL	42.309	-89.3572
Peck	ID	46.4747	-116.4262
Peck	KS	37.4777	-97.3695
Peck	MI	43.2589	-82.8168
Peckham	OK	36.8867	-97.1781
Pecktonville	MD	39.666	-78.0482
Peconic	NY	41.0391	-72.4644
Pecos	NM	35.5757	-105.6784
Peculiar	MO	38.7308	-94.4686
Pedricktown	NJ	39.7664	-75.4076
Pedro Bay	AK	59.7892	-154.1257
Peebles	OH	38.9463	-83.4094
Peekskill	NY	41.2874	-73.9236
Peeples Valley	AZ	34.2772	-112.7653
Peerless	MT	48.7823	-105.8304
Peetz	CO	40.9618	-103.1138
Peever	SD	45.5422	-96.9561
Peever Flats	SD	45.5234	-96.9355
Peggs	OK	36.0673	-95.0718
Pegram	TN	36.1037	-87.0565
Pekin	IL	40.5688	-89.6251
Pekin	ND	47.7919	-98.3278
Pekin	OH	40.7207	-81.1246
Pelahatchie	MS	32.3209	-89.808
Peletier	NC	34.7284	-77.0713
Pelham	AL	33.3218	-86.7422
Pelham	GA	31.1266	-84.1515
Pelham	NY	40.9111	-73.8077
Pelham	TN	35.3341	-85.8703
Pelham Manor	NY	40.8931	-73.8059
Pelican	AK	57.9592	-136.2151
Pelican Bay	FL	26.2349	-81.8102
Pelican Bay	TX	32.9228	-97.5189
Pelican Marsh	FL	26.2537	-81.7856
Pelican Rapids	MN	46.5703	-96.0859
Pelion	SC	33.7849	-81.2597
Pelkie	MI	46.8156	-88.6415
Pell	AL	33.5603	-86.2636
Pella	IA	41.4047	-92.9174
Pella	WI	44.7435	-88.8224
Pellston	MI	45.5516	-84.7834
Pelzer	SC	34.6436	-82.4601
Pemberton	MN	44.0085	-93.7839
Pemberton	NJ	39.9722	-74.6866
Pemberton Heights	NJ	39.9579	-74.6749
Pemberville	OH	41.4096	-83.4588
Pemberwick	CT	41.0182	-73.6562
Pembina	ND	48.9671	-97.2469
Pembine	WI	45.6367	-87.9913
Pembroke	GA	32.1445	-81.6169
Pembroke	KY	36.7745	-87.3595
Pembroke	NC	34.6766	-79.1934
Pembroke	VA	37.3219	-80.6365
Pembroke Park	FL	25.9889	-80.1803
Pembroke Pines	FL	26.0147	-80.3402
Pembrook Colony	SD	45.373	-98.993
Pen Argyl	PA	40.8678	-75.2539
Pen Mar	PA	39.7263	-77.516
Pena	TX	26.4155	-98.97
Penalosa	KS	37.7156	-98.3202
Penbrook	PA	40.278	-76.8483
Pence	IN	40.3637	-87.5128
Pence	WI	46.4103	-90.2695
Pencil Bluff	AR	34.6304	-93.735
Pender	NE	42.1106	-96.7116
Pendergrass	GA	34.1659	-83.6789
Pendleton	IN	40.0058	-85.7714
Pendleton	MO	38.8349	-91.2295
Pendleton	OR	45.6756	-118.8197
Pendleton	SC	34.6422	-82.7791
Pendleton	TX	31.1956	-97.3242
Pendroy	MT	48.073	-112.2992
Penelope	TX	31.8545	-96.9282
Penermon	MO	36.791	-89.8301
Penfield	IL	40.3047	-87.9443
Penfield	PA	41.2155	-78.5734
Penhook	VA	36.9925	-79.6376
Peninsula	OH	41.234	-81.5532
Penitas	TX	26.2583	-98.4386
Penn	PA	40.3292	-79.6421
Penn Estates	PA	41.0335	-75.24
Penn Farms	PA	40.416	-78.4134
Penn Lake Park	PA	41.1147	-75.7751
Penn State Berks	PA	40.3613	-75.976
Penn State Erie (Behrend)	PA	42.1178	-79.9858
Penn Valley	CA	39.1953	-121.1942
Penn Wynne	PA	39.9867	-75.2715
Penn Yan	NY	42.6607	-77.0531
Penndel	PA	40.1552	-74.9147
Penney Farms	FL	29.9807	-81.8108
Penngrove	CA	38.3006	-122.6706
Pennington	AL	32.2006	-88.0376
Pennington	NJ	40.3249	-74.7888
Pennington Gap	VA	36.7576	-83.0353
Pennock	MN	45.1459	-95.175
Penns Creek	PA	40.8633	-77.0555
Penns Grove	NJ	39.7277	-75.469
Pennsboro	WV	39.2841	-80.9661
Pennsburg	PA	40.3936	-75.4964
Pennsbury	PA	40.4282	-80.1011
Pennside	PA	40.3379	-75.8767
Pennsville	NJ	39.6483	-75.5003
Penntown	IN	39.2703	-85.091
Pennville	IN	40.4919	-85.1469
Pennville	PA	39.7868	-76.992
Pennwyn	PA	40.289	-75.9736
Penrose	CO	38.4213	-105.0004
Penryn	CA	38.8482	-121.1698
Penryn	PA	40.1958	-76.3698
Pensacola	FL	30.441	-87.1912
Pensacola	OK	36.4592	-95.1278
Pensacola Station	FL	30.3506	-87.3169
Penton	AL	33.0098	-85.4748
Pentress	WV	39.7116	-80.171
Pentwater	MI	43.7796	-86.4299
Peoa	UT	40.7326	-111.3294
Peoria	AZ	33.7862	-112.308
Peoria	CO	39.6533	-104.137
Peoria	IL	40.7516	-89.6172
Peoria	OK	36.9156	-94.6696
Peoria	OR	44.4507	-123.2043
Peoria Heights	IL	40.7467	-89.57
Peosta	IA	42.4477	-90.8443
Peotone	IL	41.3307	-87.7963
Pepeekeo	HI	19.8325	-155.1056
Pepin	WI	44.4428	-92.1477
Pepper Pike	OH	41.4794	-81.4602
Pepperdine University	CA	34.0423	-118.7092
Pepperell	MA	42.6755	-71.5921
Peppermill	MD	38.894	-76.8877
Peppertown	IN	39.3973	-85.1781
Pequot Lakes	MN	46.5881	-94.288
Peralta	NM	34.8283	-106.686
Percival	IA	40.7513	-95.8133
Percy	IL	38.0147	-89.6181
Perdido	AL	31.0056	-87.6303
Perdido Beach	AL	30.3539	-87.5048
Perezville	TX	26.2456	-98.4024
Perham	MN	46.5996	-95.5771
Peridot	AZ	33.3033	-110.459
Perkasie	PA	40.3717	-75.2928
Perkins	GA	32.9193	-81.9444
Perkins	MO	37.0943	-89.7747
Perkins	OK	35.9798	-97.0313
Perkinsville	IN	40.1443	-85.8586
Perla	AR	34.3648	-92.7762
Perley	MN	47.1762	-96.8015
Perrin	TX	33.0346	-98.0688
Perrinton	MI	43.1808	-84.6799
Perris	CA	33.7898	-117.2222
Perry	AR	35.0462	-92.7944
Perry	FL	30.1091	-83.5823
Perry	GA	32.472	-83.7262
Perry	IA	41.8379	-94.0933
Perry	IL	39.7822	-90.7473
Perry	KS	39.0739	-95.3875
Perry	LA	29.9532	-92.1529
Perry	MI	42.8322	-84.2241
Perry	MO	39.4336	-91.6623
Perry	NY	42.7178	-78.0053
Perry	OH	41.7637	-81.143
Perry	OK	36.2801	-97.3082
Perry	SC	33.6283	-81.3081
Perry	UT	41.4645	-112.0405
Perry Hall	MD	39.4067	-76.4778
Perry Heights	OH	40.7985	-81.4688
Perry Park	CO	39.2605	-104.9678
Perryman	MD	39.4647	-76.2159
Perryopolis	PA	40.0868	-79.7526
Perrysburg	NY	42.4585	-79.0011
Perrysburg	OH	41.539	-83.6441
Perrysville	IN	40.0532	-87.4359
Perrysville	OH	40.6584	-82.3144
Perryton	TX	36.3929	-100.7977
Perrytown	AR	33.6971	-93.5324
Perryville	AK	55.9345	-159.1558
Perryville	AR	35.012	-92.8029
Perryville	KY	37.6502	-84.9508
Perryville	MD	39.573	-76.0649
Perryville	MO	37.7263	-89.8765
Pershing	OK	36.5901	-96.2731
Persia	IA	41.5786	-95.5701
Perth	ND	48.7147	-99.4581
Perth Amboy	NJ	40.5202	-74.2713
Peru	IL	41.3492	-89.1386
Peru	IN	40.7587	-86.0706
Peru	KS	37.0803	-96.0961
Peru	NE	40.4785	-95.7314
Peru	NY	44.5793	-73.5333
Peru	PA	40.8544	-77.7672
Pescadero	CA	37.2449	-122.3789
Peshtigo	WI	45.0569	-87.7441
Pesotum	IL	39.9112	-88.2769
Petal	MS	31.3482	-89.2351
Petaluma	CA	38.2423	-122.6288
Petaluma Center	CA	38.2507	-122.7888
Peter	UT	41.7774	-112.0006
Peterborough	NH	42.8772	-71.9611
Peterman	AL	31.5837	-87.263
Peters	CA	37.9762	-121.0438
Petersburg	AK	56.7569	-132.8749
Petersburg	IL	40.0143	-89.8453
Petersburg	IN	38.4922	-87.281
Petersburg	KY	39.0476	-84.8537
Petersburg	MI	41.8997	-83.714
Petersburg	ND	48.0175	-98.0006
Petersburg	NE	41.8537	-98.0812
Petersburg	OH	40.91	-80.5336
Petersburg	PA	40.5726	-78.0506
Petersburg	TN	35.3173	-86.6406
Petersburg	TX	33.871	-101.5973
Petersburg	VA	37.2047	-77.3924
Petersburg	WV	38.9957	-79.1277
Petersham	MA	42.491	-72.1872
Peterson	IA	42.9173	-95.3431
Peterson	MN	43.7885	-91.832
Peterstown	WV	37.399	-80.795
Petersville	AK	62.4535	-150.8841
Petersville	IN	39.2263	-85.8192
Petoskey	MI	45.3648	-85.0107
Petrey	AL	31.8522	-86.204
Petroleum	IN	40.6126	-85.1527
Petrolia	PA	41.0216	-79.7168
Petrolia	TX	34.0131	-98.2318
Petronila	TX	27.6712	-97.6322
Petros	TN	36.1028	-84.4503
Pettibone	ND	47.1171	-99.5208
Pettisville	OH	41.5329	-84.2244
Pettit	OK	35.7737	-94.9768
Pettus	TX	28.6156	-97.8121
Petty	TX	33.6054	-95.8034
Pevely	MO	38.2881	-90.4
Pewamo	MI	43.002	-84.8473
Pewaukee	WI	43.0661	-88.2445
Pewee Valley	KY	38.3122	-85.4896
Peyton	CO	39.033	-104.4904
Peña Blanca	NM	35.5709	-106.332
Peña Pobre	PR	18.2174	-65.8222
Peñasco	NM	36.1703	-105.6907
Peñuelas	PR	18.0596	-66.7211
Pflugerville	TX	30.4478	-97.6021
Pharr	TX	26.1678	-98.1902
Pheasant Run	OH	41.2114	-82.1455
Pheba	MS	33.5837	-88.9494
Phelan	CA	34.4398	-117.5248
Phelps	KY	37.5091	-82.1606
Phelps	MO	40.4006	-95.595
Phelps	NY	42.9581	-77.0621
Phenix	AL	32.4537	-85.031
Phenix	VA	37.0811	-78.7485
Phil Campbell	AL	34.3515	-87.7074
Philadelphia	IN	39.7823	-85.844
Philadelphia	MO	39.8351	-91.7412
Philadelphia	MS	32.7751	-89.122
Philadelphia	NY	44.154	-75.7098
Philadelphia	PA	40.0094	-75.1333
Philadelphia	TN	35.679	-84.3999
Philip	SD	44.0409	-101.6648
Philippi	WV	39.1473	-80.0504
Philipsburg	MT	46.3324	-113.296
Philipsburg	PA	40.8929	-78.2167
Phillips	NE	40.8977	-98.2146
Phillips	OK	34.5042	-96.2222
Phillips	WI	45.694	-90.4014
Phillipsburg	GA	31.4389	-83.5203
Phillipsburg	KS	39.7512	-99.321
Phillipsburg	MO	37.5526	-92.7895
Phillipsburg	NJ	40.692	-75.179
Phillipsburg	OH	39.904	-84.401
Phillipstown	IL	38.1429	-88.0181
Phillipsville	CA	40.2107	-123.7812
Philmont	NY	42.249	-73.6469
Philo	CA	39.0658	-123.4451
Philo	IL	40.0033	-88.1564
Philo	OH	39.8613	-81.9088
Philomath	OR	44.542	-123.3595
Philpot	KY	37.7352	-87.0004
Phippsburg	CO	40.2301	-106.9508
Phoenicia	NY	42.0832	-74.3143
Phoenix	AZ	33.5722	-112.0901
Phoenix	IL	41.6118	-87.6309
Phoenix	NY	43.2309	-76.2958
Phoenix	OR	42.2748	-122.8153
Phoenix Lake	CA	38.0113	-120.309
Phoenixville	PA	40.1352	-75.5227
Picacho	AZ	32.7102	-111.4943
Picacho Hills	NM	32.3158	-106.8785
Picayune	MS	30.5308	-89.6706
Pick	ND	47.511	-101.4573
Pickens	MS	32.8913	-89.9688
Pickens	SC	34.8857	-82.7102
Pickens	WV	38.6559	-80.216
Pickensville	AL	33.2358	-88.2894
Pickering	MO	40.4502	-94.8419
Pickerington	OH	39.8875	-82.7641
Pickett	OK	34.7795	-96.7755
Pickrell	NE	40.3783	-96.7291
Pickstown	SD	43.067	-98.5296
Pickwick	MN	43.9816	-91.4946
Picnic Point	WA	47.8765	-122.3083
Pico Rivera	CA	33.9895	-118.0893
Picture Rocks	AZ	32.3247	-111.2599
Picture Rocks	PA	41.2777	-76.706
Picuris Pueblo	NM	36.2001	-105.7235
Pie	NM	34.3404	-108.1766
Piedmont	AL	33.9276	-85.6153
Piedmont	CA	37.8225	-122.23
Piedmont	KS	37.6153	-96.3793
Piedmont	MO	37.1504	-90.6957
Piedmont	OK	35.6748	-97.7535
Piedmont	SC	34.7056	-82.4667
Piedmont	SD	44.2172	-103.3754
Piedmont	WV	39.4778	-79.0465
Piedra	CO	37.4418	-107.1684
Piedra Aguza	PR	18.0351	-66.4946
Piedra Gorda	PR	18.4342	-66.8861
Pierce	CO	40.6476	-104.7801
Pierce	ID	46.4953	-115.8033
Pierce	MO	36.9469	-94.0035
Pierce	NE	42.1995	-97.5292
Pierceton	IN	41.1993	-85.7031
Pierceville	IN	39.1331	-85.1786
Pierceville	KS	37.8824	-100.6768
Piermont	NY	41.0419	-73.9108
Pierpoint	CA	36.1405	-118.6296
Pierpont	MO	38.8632	-92.313
Pierpont	SD	45.4953	-97.832
Pierre	SD	44.3752	-100.32
Pierre Part	LA	29.9554	-91.2028
Pierrepont Manor	NY	43.7388	-76.063
Pierron	IL	38.7792	-89.5918
Pierson	FL	29.2416	-81.4566
Pierson	IA	42.5436	-95.8665
Pierson	MI	43.3196	-85.4975
Pierz	MN	45.9772	-94.1008
Piffard	NY	42.8319	-77.8584
Pigeon	MI	43.8294	-83.2702
Pigeon Creek	OH	41.1101	-81.6722
Pigeon Falls	WI	44.4246	-91.2083
Pigeon Forge	TN	35.798	-83.5638
Piggott	AR	36.3872	-90.1989
Pike	CA	39.4278	-120.9997
Pike	NY	42.554	-78.1476
Pike Creek	DE	39.7487	-75.695
Pike Creek Valley	DE	39.7293	-75.6979
Pike Road	AL	32.2736	-86.1189
Pikes Creek	PA	41.3086	-76.1028
Pikesville	MD	39.3918	-76.6996
Piketon	OH	39.066	-82.9971
Pikeville	KY	37.4769	-82.5288
Pikeville	NC	35.4972	-77.9878
Pikeville	TN	35.6154	-85.1934
Pilger	NE	42.0075	-97.0549
Pilgrim	MI	44.6646	-86.2499
Pillager	MN	46.3306	-94.4774
Pillow	PA	40.6405	-76.8029
Pillsbury	ND	47.2071	-97.7957
Pilot Grove	MO	38.8736	-92.9126
Pilot Knob	MO	37.6229	-90.6448
Pilot Mound	IA	42.1592	-94.0183
Pilot Mountain	NC	36.3839	-80.4742
Pilot Point	AK	57.5411	-157.7228
Pilot Point	TX	33.3983	-96.9555
Pilot Rock	OR	45.4928	-118.8302
Pilot Station	AK	61.9482	-162.8726
Pilsen	KS	38.468	-97.0344
Piltzville	MT	46.8547	-113.8526
Pima	AZ	32.8919	-109.8443
Pimlico	SC	33.0992	-79.9596
Pimmit Hills	VA	38.9105	-77.1991
Pin Oak Acres	OK	36.1226	-95.2889
Pinal	AZ	33.3801	-110.7572
Pinardville	NH	43.0013	-71.5135
Pinch	WV	38.4064	-81.4772
Pinckard	AL	31.319	-85.5378
Pinckney	MI	42.4554	-83.9411
Pinckneyville	IL	38.0861	-89.327
Pinconning	MI	43.8572	-83.9646
Pindall	AR	36.0637	-92.8622
Pine	AZ	34.3803	-111.4605
Pine	IN	40.4495	-87.2535
Pine	MN	45.841	-92.9665
Pine Air	FL	26.6586	-80.1074
Pine Apple	AL	31.8722	-86.9891
Pine Beach	NJ	39.9361	-74.1698
Pine Bend	MN	47.4183	-95.5968
Pine Bluff	AR	34.2116	-92.0176
Pine Bluffs	WY	41.1802	-104.0748
Pine Brook	NJ	40.8699	-74.3442
Pine Brook Hill	CO	40.0384	-105.3075
Pine Bush	NY	41.6095	-74.2965
Pine Canyon	CA	36.1721	-121.143
Pine Castle	FL	28.4547	-81.3696
Pine Creek	MT	45.5078	-110.5724
Pine Crest	TN	36.2932	-82.3089
Pine Flat	CA	35.8754	-118.6438
Pine Forest	TX	30.1751	-94.0353
Pine Glen	PA	41.0887	-78.058
Pine Grove	CA	38.403	-120.6571
Pine Grove	OR	45.1135	-121.3553
Pine Grove	PA	40.5534	-76.386
Pine Grove	WA	48.6502	-118.6838
Pine Grove	WV	39.5635	-80.6848
Pine Grove Mills	PA	40.7315	-77.8884
Pine Harbor	TX	32.7683	-94.4998
Pine Haven	WY	44.3534	-104.8105
Pine Hill	AL	31.9859	-87.5875
Pine Hill	NJ	39.7857	-74.9808
Pine Hill	NY	42.1328	-74.4738
Pine Hills	CA	40.7329	-124.1611
Pine Hills	FL	28.5818	-81.4695
Pine Hollow	OR	45.2352	-121.2837
Pine Island	FL	28.5724	-82.6548
Pine Island	MN	44.1981	-92.6281
Pine Island	TX	30.0538	-96.0284
Pine Island Center	FL	26.6238	-82.1272
Pine Knoll Shores	NC	34.6972	-76.8319
Pine Knot	KY	36.6656	-84.4397
Pine Lake	AZ	35.0887	-113.8739
Pine Lake	GA	33.7907	-84.2058
Pine Lake Park	NJ	40.0016	-74.259
Pine Lakes	FL	28.9398	-81.4306
Pine Lakes Addition	SD	43.5512	-96.6354
Pine Lawn	MO	38.6953	-90.2756
Pine Level	AL	32.5795	-86.4543
Pine Level	FL	30.8892	-87.1695
Pine Level	NC	35.5033	-78.2486
Pine Manor	FL	26.5737	-81.8776
Pine Mountain	GA	32.852	-84.8516
Pine Mountain Club	CA	34.8409	-119.1685
Pine Mountain Lake	CA	37.8595	-120.1817
Pine Plains	NY	41.9777	-73.6582
Pine Point	MN	46.9853	-95.4
Pine Prairie	LA	30.782	-92.422
Pine Ridge	AL	34.4479	-85.7838
Pine Ridge	FL	28.933	-82.4762
Pine Ridge	PA	41.144	-74.987
Pine Ridge	SC	33.9023	-81.0926
Pine Ridge	SD	43.0269	-102.5524
Pine Ridge at Crestwood	NJ	39.9615	-74.3121
Pine River	MN	46.7233	-94.3966
Pine River	WI	44.1486	-89.0759
Pine Run	PA	40.6864	-80.2394
Pine Springs	MN	45.038	-92.9559
Pine Valley	CA	32.8415	-116.5107
Pine Valley	CO	39.6909	-105.4132
Pine Valley	NY	42.2303	-76.848
Pine Valley	UT	37.3904	-113.506
Pinebluff	NC	35.1089	-79.4715
Pinebrook	TX	30.3126	-95.8765
Pinecraft	FL	27.3232	-82.5007
Pinecrest	FL	25.6652	-80.3049
Pinecroft	PA	40.5644	-78.3534
Pinedale	AZ	34.3207	-110.2599
Pinedale	NM	35.6071	-108.4257
Pinedale	WY	42.8676	-109.8705
Pinehaven	NM	35.3357	-108.6709
Pinehill	NM	34.8922	-108.4224
Pinehurst	GA	32.1962	-83.7595
Pinehurst	ID	47.5363	-116.2317
Pinehurst	MA	42.5335	-71.2335
Pinehurst	NC	35.1911	-79.4698
Pinehurst	TX	30.1886	-95.7035
Pineland	FL	26.6611	-82.1481
Pineland	TX	31.247	-93.9739
Pinellas Park	FL	27.8589	-82.7082
Pines Lake	NJ	40.9987	-74.2638
Pinesburg	MD	39.6269	-77.8561
Pinesdale	MT	46.3342	-114.223
Pinetop Country Club	AZ	34.1164	-109.891
Pinetop-Lakeside	AZ	34.1484	-109.966
Pinetops	NC	35.7911	-77.6378
Pinetown	NC	35.6111	-76.8558
Pineview	GA	32.1043	-83.5089
Pineville	AR	36.1611	-92.1065
Pineville	KY	36.7475	-83.7069
Pineville	LA	31.3429	-92.4089
Pineville	MO	36.5755	-94.3915
Pineville	NC	35.0937	-80.8935
Pineville	WV	37.5845	-81.5364
Pinewood	FL	25.8694	-80.2171
Pinewood	SC	33.7396	-80.462
Pinewood Estates	TX	30.1702	-94.3183
Piney	AR	34.5029	-93.1444
Piney	OK	35.8905	-94.5559
Piney Green	NC	34.7655	-77.301
Piney Grove	GA	32.6155	-85.0388
Piney Mountain	VA	38.1621	-78.4111
Piney Point	MD	38.1479	-76.5223
Piney Point	TX	29.7565	-95.5154
Piney View	WV	37.8409	-81.1277
Pingree	ND	47.1638	-98.9086
Pingree Grove	IL	42.0876	-88.436
Pinhook	MO	36.738	-89.2695
Pinhook Corner	OK	35.5331	-94.8917
Pinion Pines	AZ	35.1466	-113.9058
Pink	OK	35.2327	-97.1
Pink Hill	NC	35.0562	-77.7436
Pinnacle	MT	48.3579	-113.649
Pinnacle	NC	36.3228	-80.4232
Pinole	CA	38.0017	-122.3185
Pinon	AZ	36.0989	-110.2191
Pinon	NM	32.6195	-105.3769
Pinopolis	SC	33.2286	-80.0386
Pinos Altos	NM	32.8665	-108.222
Pinson	AL	33.7093	-86.6636
Pinson	TN	35.479	-88.7413
Pioche	NV	37.952	-114.4435
Pioneer	CA	38.4338	-120.5861
Pioneer	FL	26.7285	-81.2172
Pioneer	KY	38.0563	-85.6793
Pioneer	LA	32.7381	-91.4381
Pioneer	OH	41.6788	-84.5501
Pioneer Junction	MT	48.3158	-115.5183
Piper	IL	40.7561	-88.1889
Piperton	TN	35.0528	-89.6096
Pipestone	MN	43.9959	-96.3111
Pippa Passes	KY	37.3342	-82.8733
Piqua	KS	37.9217	-95.5377
Piqua	OH	40.1459	-84.2435
Pirtleville	AZ	31.3609	-109.5661
Piru	CA	34.4057	-118.8051
Pisek	ND	48.3106	-97.7103
Pisgah	AL	34.6844	-85.846
Pisgah	IA	41.8299	-95.9262
Pisinemo	AZ	32.0349	-112.3192
Pismo Beach	CA	35.1532	-120.6739
Pistakee Highlands	IL	42.403	-88.2109
Pistol River	OR	42.2879	-124.3988
Pitcairn	PA	40.4078	-79.7764
Pitkas Point	AK	62.0374	-163.2681
Pitkin	CO	38.6087	-106.5149
Pitkin	LA	30.9364	-92.93
Pitman	NJ	39.7331	-75.1297
Pitsburg	OH	39.9872	-84.4878
Pittman	FL	28.9984	-81.6492
Pittman Center	TN	35.7595	-83.3885
Pitts	GA	31.9462	-83.5418
Pittsboro	IN	39.8698	-86.4639
Pittsboro	MS	33.94	-89.3373
Pittsboro	NC	35.7278	-79.1689
Pittsburg	CA	38.0168	-121.8969
Pittsburg	IL	37.7766	-88.8502
Pittsburg	IN	40.596	-86.7029
Pittsburg	KS	37.4126	-94.6983
Pittsburg	OK	34.7116	-95.8502
Pittsburg	TX	32.9992	-94.9668
Pittsburgh	PA	40.4399	-79.9757
Pittsfield	IL	39.6005	-90.8101
Pittsfield	MA	42.4518	-73.2607
Pittsfield	ME	44.7633	-69.3727
Pittsfield	NH	43.3001	-71.3315
Pittsford	MI	41.8619	-84.4771
Pittsford	NY	43.0905	-77.5166
Pittsford	VT	43.7123	-73.0253
Pittston	PA	41.3279	-75.7857
Pittsville	MD	38.394	-75.4072
Pittsville	WI	44.4417	-90.1366
Pixley	CA	35.9768	-119.3002
Piñas	PR	18.1902	-66.2332
Piñon Hills	CA	34.4456	-117.6236
Placedo	TX	28.6919	-96.8259
Placentia	CA	33.8812	-117.8548
Placerville	CA	38.7311	-120.7977
Placerville	CO	38.0053	-108.0398
Placerville	ID	43.9427	-115.946
Placitas	NM	35.3226	-106.4429
Plain	OH	40.1075	-83.2736
Plain	UT	41.3067	-112.0943
Plain	WI	43.2772	-90.0427
Plain Dealing	LA	32.907	-93.6992
Plain View	NC	35.244	-78.5602
Plainedge	NY	40.724	-73.477
Plainfield	CT	41.6752	-71.9247
Plainfield	IA	42.8445	-92.5357
Plainfield	IL	41.6303	-88.2453
Plainfield	IN	39.6932	-86.372
Plainfield	NH	43.5345	-72.3536
Plainfield	NJ	40.6154	-74.4158
Plainfield	OH	40.2051	-81.7182
Plainfield	PA	40.2012	-77.2833
Plainfield	VT	44.281	-72.4318
Plainfield	WI	44.2175	-89.4969
Plains	GA	32.0331	-84.3945
Plains	KS	37.2642	-100.5898
Plains	MT	47.4602	-114.8842
Plains	PA	41.2758	-75.8519
Plains	TX	33.1883	-102.8215
Plainsboro Center	NJ	40.3313	-74.5916
Plainview	AR	34.9899	-93.2979
Plainview	CA	36.143	-119.1353
Plainview	IA	41.6672	-90.7801
Plainview	MN	44.1647	-92.1692
Plainview	NE	42.3533	-97.7871
Plainview	NY	40.7818	-73.4731
Plainview	TN	36.1807	-83.7933
Plainview	TX	34.1911	-101.7235
Plainview Colony	SD	45.5812	-99.0115
Plainville	GA	34.4053	-85.0315
Plainville	IL	39.7848	-91.1816
Plainville	IN	38.8048	-87.1515
Plainville	KS	39.2341	-99.3008
Plainville	OH	39.1438	-84.3593
Plainwell	MI	42.4447	-85.6423
Planada	CA	37.2902	-120.3216
Plandome	NY	40.8066	-73.7016
Plandome Heights	NY	40.8021	-73.7049
Plandome Manor	NY	40.8129	-73.6987
Plankinton	SD	43.7154	-98.4836
Plano	IA	40.7556	-93.0469
Plano	IL	41.6804	-88.5363
Plano	KY	36.8772	-86.4165
Plano	TX	33.0508	-96.7479
Plant	FL	28.0154	-82.1178
Plantation	FL	26.1256	-80.2618
Plantation	KY	38.2834	-85.5936
Plantation Island	FL	25.8478	-81.377
Plantation Mobile Home Park	FL	26.7026	-80.1323
Plantersville	MS	34.2082	-88.6654
Plantersville	TX	30.3343	-95.8641
Plantsville	CT	41.5832	-72.8919
Plaquemine	LA	30.2832	-91.2438
Platea	PA	41.951	-80.3304
Platina	CA	40.3591	-122.9042
Platinum	AK	58.9526	-161.747
Plato	MN	44.7724	-94.0393
Plato	MO	37.5016	-92.2184
Platte	MO	39.3597	-94.7563
Platte	SD	43.3869	-98.8435
Platte Center	NE	41.5374	-97.4885
Platte Colony	SD	43.4679	-99.1262
Platte Woods	MO	39.2289	-94.6521
Plattekill	NY	41.6198	-74.0586
Platter	OK	33.9079	-96.534
Platteville	CO	40.2228	-104.8336
Platteville	WI	42.7279	-90.4681
Plattsburg	MO	39.5542	-94.4634
Plattsburgh	NY	44.692	-73.4583
Plattsburgh West	NY	44.6828	-73.5052
Plattsmouth	NE	41.0053	-95.8929
Plattsville	CT	41.2259	-73.2591
Plattville	IL	41.5343	-88.3836
Plaucheville	LA	30.9647	-91.9837
Playa Fortuna	PR	18.3782	-65.7438
Playas	NM	31.9126	-108.5363
Playita	PR	18.0405	-65.9071
Playita Cortada	PR	17.9734	-66.439
Plaza	ND	48.0263	-101.9587
Pleak	TX	29.4743	-95.8023
Pleasant	OH	39.9033	-81.5438
Pleasant Dale	NE	40.7912	-96.933
Pleasant Gap	PA	40.8673	-77.7441
Pleasant Garden	NC	35.952	-79.7547
Pleasant Grove	AL	33.494	-86.9781
Pleasant Grove	AR	35.8205	-91.907
Pleasant Grove	MD	39.6802	-78.6905
Pleasant Grove	OH	39.952	-81.9573
Pleasant Grove	UT	40.3715	-111.7413
Pleasant Groves	AL	34.7376	-86.1976
Pleasant Hill	CA	37.9542	-122.0758
Pleasant Hill	IA	41.5991	-93.505
Pleasant Hill	IL	39.4432	-90.8729
Pleasant Hill	LA	31.8154	-93.5164
Pleasant Hill	MO	38.806	-94.2723
Pleasant Hill	NC	36.254	-80.8946
Pleasant Hill	OH	40.0506	-84.3462
Pleasant Hill	PA	40.3372	-76.4446
Pleasant Hill	TN	35.9739	-85.202
Pleasant Hill	TX	31.0023	-94.7921
Pleasant Hills	MD	39.4862	-76.3939
Pleasant Hills	OH	39.2365	-84.5229
Pleasant Hills	PA	40.3298	-79.9596
Pleasant Hope	MO	37.4653	-93.2744
Pleasant Lake	IN	41.5743	-85.0125
Pleasant Mills	IN	40.7766	-84.8418
Pleasant Plain	IA	41.1472	-91.8596
Pleasant Plain	OH	39.2784	-84.1121
Pleasant Plains	AR	35.5545	-91.6272
Pleasant Plains	IL	39.8747	-89.9183
Pleasant Plains	NJ	40.4531	-74.5765
Pleasant Prairie	WI	42.5267	-87.8883
Pleasant Ridge	KY	37.5954	-86.9925
Pleasant Ridge	MI	42.4715	-83.1445
Pleasant Run	OH	39.2927	-84.5757
Pleasant Run Farm	OH	39.3016	-84.5493
Pleasant Valley	AK	64.8855	-146.8986
Pleasant Valley	CT	41.9083	-72.9923
Pleasant Valley	MO	39.2172	-94.4809
Pleasant Valley	NY	41.7463	-73.8263
Pleasant Valley	OR	45.3761	-123.7952
Pleasant Valley	TX	33.9376	-98.5981
Pleasant Valley	WV	39.453	-80.1554
Pleasant Valley Colony	MT	47.3379	-111.0449
Pleasant Valley Colony	SD	44.0589	-96.471
Pleasant View	IN	39.6644	-85.9386
Pleasant View	KY	36.6792	-84.128
Pleasant View	PA	40.6093	-79.5751
Pleasant View	TN	36.3893	-87.0455
Pleasant View	UT	41.3249	-112.001
Pleasantdale	NJ	40.804	-74.2746
Pleasanton	CA	37.6672	-121.8812
Pleasanton	IA	40.5824	-93.7429
Pleasanton	KS	38.1779	-94.7053
Pleasanton	NE	40.97	-99.0879
Pleasanton	NM	33.2798	-108.8809
Pleasanton	TX	28.9642	-98.4957
Pleasantville	IA	41.387	-93.2728
Pleasantville	IN	38.9644	-87.2475
Pleasantville	NJ	39.3888	-74.5143
Pleasantville	NY	41.134	-73.7841
Pleasantville	OH	39.8098	-82.5224
Pleasantville	PA	41.5935	-79.5808
Pleasure Bend	LA	29.9221	-90.6412
Pleasure Point	CA	36.9597	-121.97
Pleasureville	KY	38.3515	-85.1112
Pleasureville	PA	40.0012	-76.7057
Plentywood	MT	48.776	-104.5573
Plessis	NY	44.2735	-75.8575
Plevna	KS	37.9716	-98.3096
Plevna	MO	39.9809	-92.0836
Plevna	MT	46.422	-104.5211
Plover	IA	42.8766	-94.6223
Plover	WI	44.462	-89.538
Pluckemin	NJ	40.6453	-74.6346
Plum	PA	40.5019	-79.7482
Plum	TX	29.9323	-96.9812
Plum	WI	44.6356	-92.1917
Plum Branch	SC	33.849	-82.2638
Plum Creek	VA	37.1271	-80.5034
Plum Grove	TX	30.2008	-95.0956
Plum Springs	KY	37.0228	-86.3801
Plum Valley	IL	41.4611	-87.5442
Plumas Eureka	CA	39.7982	-120.6644
Plumas Lake	CA	38.9791	-121.5581
Plumerville	AR	35.1594	-92.6431
Plummer	ID	47.3301	-116.8849
Plummer	MN	47.9152	-96.0415
Plumsteadville	PA	40.3846	-75.1393
Plumville	PA	40.7925	-79.1794
Plumwood	OH	40.0088	-83.4148
Plush	OR	42.405	-119.8993
Plymouth	CA	38.4717	-120.8572
Plymouth	IA	43.2464	-93.1233
Plymouth	IL	40.2921	-90.9163
Plymouth	IN	41.3488	-86.3193
Plymouth	MA	41.9583	-70.6638
Plymouth	MI	42.3712	-83.4676
Plymouth	MN	45.0223	-93.4629
Plymouth	NC	35.8585	-76.7482
Plymouth	NE	40.3025	-96.9885
Plymouth	NH	43.7388	-71.7026
Plymouth	OH	40.997	-82.6674
Plymouth	PA	41.2409	-75.952
Plymouth	UT	41.8736	-112.1468
Plymouth	WI	43.7453	-87.9653
Plymouth Meeting	PA	40.1097	-75.2804
Plymptonville	PA	41.0436	-78.4508
Poca	WV	38.4744	-81.8119
Pocahontas	AR	36.2634	-90.9712
Pocahontas	IA	42.737	-94.666
Pocahontas	IL	38.8244	-89.5388
Pocahontas	MO	37.5016	-89.6398
Pocahontas	TN	35.0547	-88.8019
Pocahontas	VA	37.3097	-81.3458
Pocasset	MA	41.687	-70.6496
Pocasset	OK	35.178	-97.9592
Pocatello	ID	42.8727	-112.4638
Pocola	OK	35.2515	-94.4679
Pocomoke	MD	38.0632	-75.5592
Pocono Mountain Lake Estates	PA	41.1553	-74.9651
Pocono Pines	PA	41.1163	-75.4588
Pocono Ranch Lands	PA	41.1717	-74.9513
Pocono Springs	PA	41.28	-75.4014
Pocono Woodland Lakes	PA	41.3236	-74.8908
Poestenkill	NY	42.6942	-73.5532
Poetry	TX	32.8394	-96.2595
Poinciana	FL	28.1187	-81.4792
Poinsett Colony	SD	44.6414	-96.9003
Point	TX	32.9371	-95.8634
Point Arena	CA	38.9123	-123.6956
Point Baker	AK	56.3481	-133.6168
Point Baker	FL	30.6866	-87.0517
Point Blank	TX	30.7482	-95.2137
Point Clear	AL	30.4861	-87.9111
Point Comfort	TX	28.6684	-96.557
Point Hope	AK	68.3442	-166.6812
Point Isabel	IN	40.4219	-85.8226
Point Lay	AK	69.7371	-162.8346
Point Lookout	NY	40.5906	-73.5794
Point MacKenzie	AK	61.3427	-150.0485
Point Marion	PA	39.7356	-79.9005
Point Place	LA	31.6876	-93.025
Point Pleasant	NJ	40.0777	-74.0699
Point Pleasant	WV	38.8502	-82.132
Point Pleasant Beach	NJ	40.0926	-74.0452
Point Possession	AK	60.9231	-150.6888
Point Reyes Station	CA	38.0846	-122.8092
Point Roberts	WA	48.9847	-123.0595
Point Venture	TX	30.3841	-97.9982
Point View	PA	40.4895	-78.2419
Point of Rocks	MD	39.2782	-77.5291
Point of Rocks	WY	41.6831	-108.7754
Pointe a la Hache	LA	29.5738	-89.7808
Poipu	HI	21.886	-159.4572
Pojoaque	NM	35.8962	-106.0105
Poland	IN	39.4446	-86.9543
Poland	NY	43.2257	-75.0627
Poland	OH	41.0229	-80.6154
Pole Ojea	PR	17.9724	-67.182
Polebridge	MT	48.7615	-114.2816
Polk	FL	28.1805	-81.83
Polk	IA	41.7818	-93.7226
Polk	NE	41.0752	-97.7838
Polk	OH	40.9452	-82.2143
Polk	PA	41.3684	-79.9293
Polkton	NC	35.003	-80.1963
Polkville	MS	32.1909	-89.696
Polkville	NC	35.4163	-81.644
Pollard	AL	31.0239	-87.173
Pollard	AR	36.4296	-90.2671
Pollock	LA	31.4941	-92.4413
Pollock	MO	40.3584	-93.0837
Pollock	SD	45.9005	-100.2885
Pollock Pines	CA	38.7576	-120.591
Pollocksville	NC	35.006	-77.2222
Polo	IL	41.9848	-89.5804
Polo	MO	39.5517	-94.036
Polonia	WI	44.5805	-89.4106
Polson	MT	47.6882	-114.1408
Polvadera	NM	34.202	-106.9172
Pomaria	SC	34.2687	-81.4178
Pomeroy	IA	42.5519	-94.6779
Pomeroy	OH	39.0347	-82.0324
Pomeroy	PA	39.9648	-75.8829
Pomeroy	WA	46.4738	-117.5965
Pomfret	MD	38.5699	-77.0304
Pomona	CA	34.0585	-117.7611
Pomona	KS	38.6112	-95.4544
Pomona	MO	36.8683	-91.9133
Pomona	NJ	39.4688	-74.5502
Pomona	NY	41.1892	-74.0542
Pomona Park	FL	29.503	-81.5865
Pompano Beach	FL	26.2416	-80.1339
Pompeys Pillar	MT	45.9906	-107.9504
Pompton Lakes	NJ	41.0027	-74.2867
Pompton Plains	NJ	40.9674	-74.307
Ponca	AR	36.0293	-93.3624
Ponca	NE	42.5649	-96.7092
Ponca	OK	36.721	-97.0684
Ponce	PR	17.9997	-66.6237
Ponce Inlet	FL	29.0928	-80.9317
Ponce de Leon	FL	30.724	-85.9369
Poncha Springs	CO	38.5211	-106.0726
Ponchatoula	LA	30.4406	-90.4428
Pond Creek	OK	36.6678	-97.8024
Ponder	TX	33.1717	-97.2965
Pondera Colony	MT	48.2399	-112.4181
Ponderay	ID	48.3048	-116.5366
Ponderosa	CA	36.1047	-118.5319
Ponderosa	NM	35.6555	-106.6545
Ponderosa Park	CO	39.3987	-104.6352
Ponderosa Pine	NM	34.9709	-106.3396
Ponderosa Pines	MT	46.0321	-111.3671
Pondsville	MD	39.6234	-77.5916
Ponemah	MN	48.0348	-94.8983
Poneto	IN	40.6571	-85.2222
Ponshewaing	MI	45.4208	-84.8058
Pontiac	IL	40.8893	-88.6414
Pontiac	MI	42.6492	-83.2874
Pontiac	MO	36.52	-92.6051
Pontoon Beach	IL	38.7218	-90.0636
Pontoosuc	IL	40.6286	-91.2107
Pontotoc	MS	34.2509	-89.0083
Pontotoc	OK	34.4888	-96.629
Pony	MT	45.6628	-111.8826
Poole	KY	37.6396	-87.648
Poole	NE	40.9923	-98.9606
Pooler	GA	32.1056	-81.256
Poolesville	MD	39.1418	-77.4105
Pope	MS	34.2158	-89.9448
Pope-Vannoy Landing	AK	59.5706	-154.4472
Popejoy	IA	42.5938	-93.4278
Poplar	MT	48.1105	-105.1969
Poplar	WI	46.5818	-91.7823
Poplar Bluff	MO	36.7633	-90.414
Poplar Grove	AR	34.5522	-90.8542
Poplar Grove	IL	42.3511	-88.8438
Poplar Hills	KY	38.178	-85.693
Poplar Plains	CT	41.1689	-73.3782
Poplar-Cotton Center	CA	36.0577	-119.1502
Poplarville	MS	30.8397	-89.5301
Popponesset	MA	41.5736	-70.4634
Popponesset Island	MA	41.5839	-70.4601
Poquonock Bridge	CT	41.3364	-72.0123
Poquoson	VA	37.1284	-76.3035
Poquott	NY	40.953	-73.0909
Porcupine	ND	46.2218	-101.1001
Porcupine	SD	43.2685	-102.3353
Port Alexander	AK	56.2376	-134.6527
Port Allegany	PA	41.8152	-78.2765
Port Allen	LA	30.4438	-91.2074
Port Alsworth	AK	60.1567	-154.3396
Port Angeles	WA	48.1192	-123.448
Port Angeles East	WA	48.1097	-123.3671
Port Aransas	TX	27.8209	-97.0892
Port Arthur	TX	29.9	-93.8944
Port Austin	MI	44.0426	-82.9951
Port Barre	LA	30.5555	-91.956
Port Barrington	IL	42.2442	-88.1951
Port Byron	IL	41.6243	-90.3302
Port Byron	NY	43.0371	-76.6253
Port Carbon	PA	40.6969	-76.1666
Port Charlotte	FL	26.9895	-82.1137
Port Chester	NY	41.0047	-73.6672
Port Clarence	AK	65.1095	-166.7647
Port Clinton	OH	41.5097	-82.9383
Port Clinton	PA	40.5833	-76.0308
Port Colden	NJ	40.7664	-74.9534
Port Costa	CA	38.0445	-122.1849
Port Deposit	MD	39.6106	-76.0981
Port Dickinson	NY	42.1356	-75.8944
Port Edwards	WI	44.3432	-89.8544
Port Elizabeth	NJ	39.3099	-74.9714
Port Ewen	NY	41.9042	-73.9772
Port Gamble Tribal Community	WA	47.8462	-122.5574
Port Gibson	MS	31.9558	-90.9834
Port Gibson	NY	43.0334	-77.1552
Port Graham	AK	59.3398	-151.8465
Port Hadlock-Irondale	WA	48.0328	-122.7914
Port Heiden	AK	56.9652	-158.5864
Port Henry	NY	44.0454	-73.4613
Port Hope	MI	43.9394	-82.715
Port Hueneme	CA	34.1621	-119.2042
Port Huron	MI	42.9938	-82.4337
Port Isabel	TX	26.063	-97.2467
Port Jefferson	NY	40.9422	-73.0528
Port Jefferson	OH	40.3306	-84.0924
Port Jefferson Station	NY	40.9259	-73.0652
Port Jervis	NY	41.378	-74.6908
Port LaBelle	FL	26.7606	-81.3839
Port Lavaca	TX	28.618	-96.6283
Port Leyden	NY	43.5847	-75.34
Port Lions	AK	57.867	-152.8562
Port Ludlow	WA	47.9146	-122.6951
Port Mansfield	TX	26.5694	-97.4424
Port Matilda	PA	40.8	-78.0526
Port Monmouth	NJ	40.4342	-74.1007
Port Morris	NJ	40.9063	-74.6841
Port Murray	NJ	40.7928	-74.9272
Port Neches	TX	29.9608	-93.9618
Port Norris	NJ	39.2624	-75.0465
Port O'Connor	TX	28.446	-96.4201
Port Orange	FL	29.1134	-81.0132
Port Orchard	WA	47.5384	-122.6324
Port Orford	OR	42.7493	-124.4981
Port Penn	DE	39.5152	-75.5814
Port Protection	AK	56.3319	-133.6064
Port Reading	NJ	40.5674	-74.2449
Port Republic	NJ	39.5348	-74.4761
Port Republic	VA	38.2831	-78.8132
Port Richey	FL	28.275	-82.725
Port Royal	PA	40.5338	-77.3895
Port Royal	SC	32.3554	-80.7003
Port Royal	VA	38.1649	-77.1993
Port Salerno	FL	27.1452	-80.1887
Port Sanilac	MI	43.4277	-82.5447
Port St. Joe	FL	29.8176	-85.3091
Port St. John	FL	28.4757	-80.8104
Port St. Lucie	FL	27.2806	-80.3883
Port Sulphur	LA	29.5045	-89.722
Port Tobacco	MD	38.5123	-77.0205
Port Townsend	WA	48.1218	-122.7879
Port Trevorton	PA	40.6925	-76.8937
Port Vincent	LA	30.3364	-90.8436
Port Vue	PA	40.3379	-79.8741
Port Washington	NY	40.8275	-73.68
Port Washington	OH	40.3267	-81.5194
Port Washington	WI	43.3849	-87.8841
Port Washington North	NY	40.843	-73.7001
Port Wentworth	GA	32.192	-81.2057
Port William	OH	39.5519	-83.7857
Port Wing	WI	46.7756	-91.3806
Portage	IN	41.5916	-87.1789
Portage	MI	42.197	-85.5914
Portage	OH	41.3232	-83.6468
Portage	PA	40.3869	-78.6747
Portage	UT	41.9756	-112.2405
Portage	WI	43.549	-89.4659
Portage Creek	AK	58.9054	-157.6698
Portage Des Sioux	MO	38.93	-90.3407
Portage Lakes	OH	41.0093	-81.5394
Portageville	MO	36.4295	-89.6993
Portal	GA	32.5382	-81.9288
Portal	ND	48.9944	-102.5484
Portales	NM	34.1773	-103.3551
Porter	IN	41.6275	-87.0827
Porter	MN	44.6414	-96.1699
Porter	OK	35.8684	-95.516
Porter	WA	46.9487	-123.2802
Porter Heights	TX	30.1484	-95.3237
Porterdale	GA	33.5737	-83.8948
Porters Neck	NC	34.2932	-77.7706
Portersville	PA	40.9243	-80.1469
Porterville	CA	36.0635	-119.0336
Porterville	MS	32.6854	-88.4713
Portia	AR	36.0849	-91.071
Portis	KS	39.5637	-98.6916
Portland	AR	33.2379	-91.5109
Portland	CO	38.0892	-107.6952
Portland	CT	41.5775	-72.6198
Portland	IA	43.1226	-93.1375
Portland	IN	40.4377	-84.9835
Portland	ME	43.6332	-70.1853
Portland	MI	42.8698	-84.8989
Portland	ND	47.4995	-97.3693
Portland	OR	45.537	-122.65
Portland	PA	40.9221	-75.0983
Portland	TN	36.5975	-86.5266
Portland	TX	27.889	-97.3316
Portlandville	NY	42.537	-74.9632
Portola	CA	39.8208	-120.4743
Portola Valley	CA	37.3652	-122.2327
Portsmouth	IA	41.6503	-95.5195
Portsmouth	NH	43.0606	-70.7803
Portsmouth	OH	38.7534	-82.9495
Portsmouth	VA	36.8593	-76.357
Portville	NY	42.0367	-78.3373
Porum	OK	35.3571	-95.2634
Posen	IL	41.6291	-87.6858
Posen	MI	45.2622	-83.6989
Posey	CA	35.8053	-118.6826
Poseyville	IN	38.1698	-87.7833
Poso Park	CA	35.8113	-118.6365
Post	TX	33.1909	-101.3815
Post Falls	ID	47.7256	-116.9442
Post Lake	WI	45.4305	-89.0903
Post Mountain	CA	40.4159	-123.2316
Post Oak Bend	TX	32.6412	-96.3222
Poston	AZ	33.9921	-114.4045
Postville	IA	43.0842	-91.5677
Potala Pastillo	PR	17.992	-66.4967
Poteau	OK	35.0667	-94.6103
Poteet	TX	29.0373	-98.5728
Poth	TX	29.0721	-98.0806
Potlatch	ID	46.923	-116.8983
Potlicker Flats	PA	40.727	-77.606
Potomac	IL	40.3067	-87.7976
Potomac	MD	39.0133	-77.1936
Potomac	MT	46.8813	-113.5751
Potomac Heights	MD	38.5982	-77.1323
Potomac Mills	VA	38.6565	-77.2988
Potomac Park	CA	35.3635	-118.965
Potomac Park	MD	39.6126	-78.8083
Potosi	MO	37.9337	-90.775
Potosi	TX	32.3357	-99.6843
Potosi	WI	42.6855	-90.7077
Potrero	CA	32.6131	-116.6068
Potsdam	NY	44.6708	-74.9835
Potsdam	OH	39.9637	-84.4148
Pottawattamie Park	IN	41.7233	-86.8671
Potter	NE	41.2173	-103.3074
Potter	WI	44.1185	-88.1017
Potter Lake	WI	42.8201	-88.3431
Potter Valley	CA	39.3171	-123.1099
Potters Hill	NC	34.9645	-77.7032
Potters Mills	PA	40.8024	-77.6271
Pottersville	NJ	40.7136	-74.7257
Pottersville	NY	43.738	-73.8215
Potterville	MI	42.6291	-84.745
Pottery Addition	OH	40.4025	-80.6244
Potts Camp	MS	34.6492	-89.3064
Pottsboro	TX	33.7703	-96.6713
Pottsgrove	PA	40.2644	-75.6093
Pottstown	PA	40.2509	-75.6448
Pottsville	AR	35.2306	-93.0608
Pottsville	PA	40.6799	-76.2092
Potwin	KS	37.9386	-97.0183
Poughkeepsie	NY	41.6946	-73.9199
Poulan	GA	31.5145	-83.7898
Poulsbo	WA	47.7411	-122.6422
Poultney	VT	43.5178	-73.236
Pound	VA	37.1261	-82.6073
Pound	WI	45.0989	-88.0324
Pounding Mill	VA	37.0786	-81.7122
Poway	CA	32.9877	-117.0218
Powder Horn	WY	44.6912	-106.9727
Powder River	WY	43.0521	-106.9906
Powder Springs	GA	33.8642	-84.682
Powderly	KY	37.2394	-87.1539
Powderly	TX	33.809	-95.499
Powdersville	SC	34.78	-82.4976
Powell	AL	34.5326	-85.8976
Powell	OH	40.1677	-83.0816
Powell	TN	36.0359	-84.0297
Powell	TX	32.1099	-96.322
Powell	WY	44.7618	-108.7576
Powells Crossroads	TN	35.1848	-85.4848
Powellsville	NC	36.2253	-76.9316
Powellton	WV	38.0941	-81.322
Powellville	MD	38.3301	-75.3747
Power	MT	47.7213	-111.7003
Powers	MI	45.688	-87.5265
Powers	OR	42.885	-124.0762
Powers Lake	ND	48.564	-102.6456
Powers Lake	WI	42.5415	-88.296
Powersville	MO	40.5498	-93.2997
Powhatan	AR	36.0873	-91.1239
Powhatan	LA	31.8738	-93.2032
Powhatan	VA	37.5421	-77.9271
Powhatan Point	OH	39.8623	-80.8096
Powhattan	KS	39.7617	-95.634
Pownal	VT	42.7653	-73.2342
Pownal Center	VT	42.7977	-73.2215
Poy Sippi	WI	44.1367	-88.9981
Poydras	LA	29.8596	-89.8873
Poyen	AR	34.3242	-92.642
Poynette	WI	43.3922	-89.4048
Poynor	TX	32.0793	-95.5924
Prado Verde	TX	31.8898	-106.6135
Praesel	TX	30.6315	-97.0283
Prague	NE	41.3095	-96.8082
Prague	OK	35.4968	-96.6999
Prairie	IA	41.5954	-93.2393
Prairie	IL	40.621	-90.4649
Prairie	KS	38.9868	-94.6362
Prairie	OR	44.4611	-118.7094
Prairie	SD	45.5361	-102.8171
Prairie Creek	AR	36.3295	-94.0589
Prairie Creek	IN	39.2732	-87.4981
Prairie Elk Colony	MT	48.0147	-105.7982
Prairie Farm	WI	45.2364	-91.98
Prairie Grove	AR	35.9861	-94.3034
Prairie Grove	IL	42.2739	-88.2699
Prairie Heights	WA	47.1497	-122.1092
Prairie Hill	MO	39.5208	-92.7362
Prairie Home	MO	38.8136	-92.5906
Prairie Home	NE	40.862	-96.5245
Prairie Ridge	WA	47.1444	-122.1392
Prairie Rose	ND	46.8171	-96.8354
Prairie View	KS	39.832	-99.5733
Prairie View	TX	30.0829	-95.9771
Prairie du Chien	WI	43.0433	-91.1373
Prairie du Rocher	IL	38.0817	-90.0976
Prairie du Sac	WI	43.2939	-89.7352
Prairieburg	IA	42.2375	-91.4257
Prairieton	IN	39.3723	-87.472
Prairietown	IL	38.9665	-89.9235
Prairieville	LA	30.3135	-90.9581
Prairiewood	SD	45.5094	-98.4194
Prathersville	MO	39.3153	-94.2738
Pratt	KS	37.6986	-98.7659
Pratt	WV	38.2076	-81.3873
Prattsburgh	NY	42.5248	-77.2883
Prattsville	AR	34.3185	-92.5431
Prattsville	NY	42.3472	-74.4287
Prattville	AL	32.449	-86.4494
Prattville	CA	40.206	-121.1575
Pray	MT	45.4169	-110.6481
Preakness	NJ	40.9382	-74.2249
Preble	IN	40.8326	-85.0099
Preemption	IL	41.3131	-90.5787
Premont	TX	27.3585	-98.1244
Prentice	WI	45.5412	-90.2928
Prentiss	MS	31.5995	-89.8747
Prescott	AR	33.8043	-93.3912
Prescott	AZ	34.5922	-112.4467
Prescott	IA	41.0236	-94.6128
Prescott	KS	38.0631	-94.6925
Prescott	MI	44.1916	-83.9322
Prescott	OR	46.0476	-122.8871
Prescott	WA	46.2988	-118.3126
Prescott	WI	44.7534	-92.789
Prescott Valley	AZ	34.5979	-112.3185
Presho	SD	43.9072	-100.0584
Presidential Lakes Estates	NJ	39.915	-74.5635
Presidio	TX	29.5603	-104.3653
Presque Isle	ME	46.689	-67.9919
Presque Isle Harbor	MI	45.324	-83.4899
Presquille	LA	29.5586	-90.6386
Prestbury	IL	41.786	-88.424
Preston	IA	42.0492	-90.397
Preston	ID	42.0994	-111.8807
Preston	KS	37.7584	-98.5578
Preston	MD	38.7102	-75.9075
Preston	MN	43.6726	-92.0828
Preston	MO	37.941	-93.2127
Preston	NE	40.0346	-95.5181
Preston	NV	38.9149	-115.0637
Preston	OK	35.7114	-95.9889
Preston	TX	33.8655	-96.6635
Preston Heights	IL	41.4953	-88.0809
Preston-Potter Hollow	NY	42.433	-74.2288
Prestonsburg	KY	37.6816	-82.7659
Prestonville	KY	38.682	-85.1935
Pretty Bayou	FL	30.2001	-85.6977
Pretty Prairie	KS	37.7801	-98.0225
Prewitt	NM	35.3683	-108.0749
Price	UT	39.604	-110.8004
Prices Fork	VA	37.2063	-80.4881
Priceville	AL	34.5296	-86.8822
Prichard	AL	30.7733	-88.1314
Prichard	WV	38.2368	-82.6039
Priddy	TX	31.676	-98.5114
Prien	LA	30.151	-93.2742
Priest River	ID	48.1843	-116.9054
Primera	TX	26.2232	-97.7517
Primghar	IA	43.0863	-95.6206
Primrose	AK	60.3416	-149.2964
Primrose	NE	41.6238	-98.2374
Prince	WV	37.856	-81.0862
Prince Frederick	MD	38.5438	-76.5879
Prince George	VA	37.2209	-77.2683
Prince's Lakes	IN	39.3511	-86.1084
Princess Anne	MD	38.2051	-75.6964
Princeton	AR	33.9775	-92.6242
Princeton	CA	39.4016	-122.0194
Princeton	FL	25.5406	-80.3984
Princeton	IA	41.6695	-90.3576
Princeton	ID	46.9172	-116.8261
Princeton	IL	41.3806	-89.4641
Princeton	IN	38.3545	-87.5795
Princeton	KS	38.4862	-95.2701
Princeton	KY	37.1065	-87.8849
Princeton	MN	45.5682	-93.5903
Princeton	MO	40.3963	-93.5888
Princeton	NC	35.4667	-78.1616
Princeton	NE	40.576	-96.706
Princeton	NJ	40.3582	-74.6667
Princeton	SC	34.4913	-82.2959
Princeton	TX	33.2015	-96.518
Princeton	WI	43.8559	-89.1249
Princeton	WV	37.3688	-81.0962
Princeton Junction	NJ	40.3232	-74.6219
Princeton Meadows	NJ	40.3356	-74.5647
Princeville	HI	22.2197	-159.4814
Princeville	IL	40.9348	-89.7547
Princeville	NC	35.8876	-77.529
Prineville	OR	44.2985	-120.8607
Prineville Lake Acres	OR	44.1676	-120.7889
Pringle	PA	41.2773	-75.9013
Pringle	SD	43.609	-103.5946
Prinsburg	MN	44.9349	-95.187
Prior Lake	MN	44.7256	-93.4409
Pritchett	CO	37.37	-102.8587
Privateer	SC	33.8168	-80.3914
Proberta	CA	40.0762	-122.1776
Proctor	MN	46.7408	-92.2281
Proctor	OK	35.9804	-94.7363
Proctor	TX	31.9867	-98.4304
Proctor	VT	43.6764	-73.0454
Proctorsville	VT	43.3808	-72.6415
Proctorville	NC	34.4752	-79.037
Proctorville	OH	38.4376	-82.3821
Progreso	TX	26.0961	-97.9566
Progreso Lakes	TX	26.069	-97.9607
Progress	FL	27.8856	-82.3643
Progress	PA	40.2901	-76.8394
Promise	IA	40.7476	-93.1483
Promised Land	SC	34.1277	-82.2307
Prompton	PA	41.5937	-75.3246
Pronghorn	OR	44.1881	-121.1817
Prophetstown	IL	41.6697	-89.9347
Prospect	IN	38.5867	-86.6164
Prospect	KY	38.3469	-85.6089
Prospect	LA	31.4464	-92.4964
Prospect	NC	34.7358	-79.2252
Prospect	NY	43.3022	-75.1525
Prospect	OH	40.4539	-83.1848
Prospect	OR	42.7547	-122.4711
Prospect	PA	40.8992	-80.0486
Prospect	TN	35.0219	-86.9989
Prospect Heights	IL	42.1037	-87.929
Prospect Park	NJ	40.9416	-74.1741
Prospect Park	PA	39.8861	-75.3074
Prosper	TX	33.2413	-96.8124
Prosperity	SC	34.2134	-81.5284
Prosperity	WV	37.8382	-81.1968
Prosser	NE	40.6874	-98.578
Prosser	WA	46.209	-119.7677
Protection	KS	37.2004	-99.4808
Protivin	IA	43.2167	-92.0889
Provencal	LA	31.6547	-93.2001
Providence	AL	32.3424	-87.7761
Providence	KY	37.3991	-87.7517
Providence	RI	41.8231	-71.4188
Providence	TX	33.2378	-96.9568
Providence	UT	41.7036	-111.8133
Provincetown	MA	42.0565	-70.1785
Provo	SD	43.1937	-103.8329
Provo	UT	40.2453	-111.6451
Prudenville	MI	44.3008	-84.6655
Prudhoe Bay	AK	70.3659	-148.7494
Prue	OK	36.2494	-96.2665
Prunedale	CA	36.8117	-121.655
Pryor	MT	45.4114	-108.53
Pryor Creek	OK	36.2997	-95.3113
Pryorsburg	KY	36.6898	-88.7064
Puako	HI	19.9591	-155.8491
Puckett	MS	32.0868	-89.7817
Pueblito	NM	36.0727	-106.0811
Pueblito del Carmen	PR	18.0315	-66.1656
Pueblito del Río	PR	18.228	-65.8615
Pueblitos	NM	34.6121	-106.781
Pueblo	CO	38.2692	-104.6108
Pueblo	NM	35.3272	-105.4354
Pueblo East	TX	27.6748	-99.1896
Pueblo Nuevo	TX	27.4939	-99.3099
Pueblo Pintado	NM	35.9614	-107.6224
Pueblo West	CO	38.3158	-104.785
Pueblo of Sandia	NM	35.2537	-106.5706
Puerto Real	PR	18.0764	-67.1873
Puerto de Luna	NM	34.8297	-104.6222
Puget Island	WA	46.1757	-123.3819
Pughtown	PA	40.1709	-75.6576
Puhi	HI	21.9616	-159.3917
Pukalani	HI	20.8329	-156.3415
Pukwana	SD	43.7791	-99.1843
Pulaski	GA	32.3907	-81.9534
Pulaski	IA	40.6944	-92.2742
Pulaski	IL	37.2209	-89.2066
Pulaski	IN	40.98	-86.6521
Pulaski	NY	43.5655	-76.126
Pulaski	OH	41.5108	-84.5079
Pulaski	PA	41.1114	-80.4306
Pulaski	TN	35.193	-87.0347
Pulaski	VA	37.0528	-80.7619
Pulaski	WI	44.6682	-88.2343
Pulcifer	WI	44.8499	-88.363
Pullman	WA	46.7331	-117.1683
Pullman	WV	39.188	-80.949
Pulpotio Bareas	NM	32.2179	-107.7728
Pultneyville	NY	43.2737	-77.1724
Pump Back	OK	36.2607	-95.1211
Pumpkin Center	CA	35.2653	-119.0324
Pumpkin Center	NC	34.786	-77.3642
Pumpkin Hollow	OK	36.006	-94.8414
Punaluu	HI	21.5819	-157.8896
Pungoteague	VA	37.6286	-75.8165
Punta Gorda	FL	26.8978	-82.0658
Punta Rassa	FL	26.4998	-82.0021
Punta Santiago	PR	18.1609	-65.7588
Punta de Agua	NM	34.6016	-106.2922
Punxsutawney	PA	40.9437	-78.9748
Pupukea	HI	21.6522	-158.0579
Purcell	MO	37.2433	-94.4394
Purcell	OK	35.0237	-97.3737
Purcellville	VA	39.1375	-77.7114
Purdin	MO	39.9502	-93.1645
Purdy	MO	36.8188	-93.9206
Purdy	WA	47.3965	-122.6046
Purple Sage	WY	41.5514	-109.3202
Purty Rock	NM	35.4903	-108.8953
Purvis	MS	31.1464	-89.4063
Puryear	TN	36.4414	-88.3324
Put-in-Bay	OH	41.6533	-82.8175
Putnam	AL	32.0181	-88.0331
Putnam	CT	41.9168	-71.9107
Putnam	OK	35.8559	-98.9682
Putnam	TX	32.3703	-99.1955
Putnam Lake	NY	41.4743	-73.5505
Putnamville	IN	39.5717	-86.883
Putney	GA	31.4747	-84.1052
Putney	VT	42.9713	-72.5277
Puxico	MO	36.9505	-90.1588
Puyallup	WA	47.179	-122.2915
Puzzletown	PA	40.3795	-78.4917
Pyatt	AR	36.2507	-92.8466
Pylesville	MD	39.6879	-76.3884
Pymatuning Central	PA	41.5884	-80.4784
Pymatuning North	PA	41.6661	-80.4653
Pymatuning South	PA	41.5125	-80.4763
Pyote	TX	31.5381	-103.1225
Pájaros	PR	18.3609	-66.2184
Quail	TX	34.9144	-100.3809
Quail Creek	TX	28.7773	-97.0848
Quail Ridge	FL	28.3486	-82.5549
Quaker	OH	39.9697	-81.2974
Quakertown	PA	40.4397	-75.3458
Quamba	MN	45.915	-93.1759
Quanah	TX	34.2954	-99.7429
Quantico	MD	38.38	-75.755
Quantico	VA	38.5224	-77.2901
Quantico Base	VA	38.5228	-77.3183
Quapaw	OK	36.949	-94.7865
Quarryville	PA	39.8955	-76.162
Quartz Hill	CA	34.652	-118.2159
Quartzsite	AZ	33.6675	-114.217
Quasqueton	IA	42.3948	-91.7577
Quasset Lake	CT	41.9223	-71.9814
Quay	OK	36.1607	-96.7083
Quebrada	PR	18.3604	-66.8355
Quebrada Prieta	PR	18.2943	-65.9038
Quebrada del Agua	PR	18.0386	-66.6839
Quebradillas	PR	18.4713	-66.9349
Quechee	VT	43.6445	-72.419
Queen	MO	40.4118	-92.5667
Queen	TX	33.1502	-94.1532
Queen Anne	MD	38.9065	-76.7063
Queen Creek	AZ	33.2394	-111.6133
Queen Valley	AZ	33.283	-111.305
Queens Gate	PA	39.9406	-76.6874
Queensland	MD	38.7952	-76.7956
Queenstown	MD	38.9867	-76.1633
Queets	WA	47.5263	-124.3448
Quemado	NM	34.3406	-108.5061
Quemado	TX	28.9471	-100.6237
Quenemo	KS	38.5802	-95.5266
Quentin	PA	40.2831	-76.4362
Quesada	TX	26.2815	-98.582
Questa	NM	36.7124	-105.5992
Qui-nai-elt	WA	47.2502	-124.1902
Quicksburg	VA	38.6909	-78.6824
Quilcene	WA	47.8392	-122.9123
Quimby	IA	42.6291	-95.6441
Quinby	SC	34.228	-79.7357
Quinby	VA	37.5533	-75.7368
Quincy	CA	39.931	-120.9549
Quincy	FL	30.566	-84.5858
Quincy	IL	39.9337	-91.3793
Quincy	MA	42.261	-71.009
Quincy	MI	41.9428	-84.8826
Quincy	OH	40.2955	-83.9687
Quincy	WA	47.2349	-119.8525
Quinebaug	CT	42.0115	-71.9261
Quinhagak	AK	59.7513	-161.8972
Quinlan	OK	36.4562	-99.0457
Quinlan	TX	32.909	-96.1313
Quinn	SD	43.9866	-102.1263
Quinnesec	MI	45.8033	-87.9964
Quinnipiac University	CT	41.4201	-72.8936
Quintana	TX	28.9151	-95.332
Quinter	KS	39.0666	-100.2347
Quinton	NJ	39.5475	-75.4109
Quinton	OK	35.1261	-95.3665
Quinwood	WV	38.0585	-80.7059
Quiogue	NY	40.8197	-72.6282
Quitaque	TX	34.3674	-101.0556
Quitman	AR	35.3817	-92.2147
Quitman	GA	30.7845	-83.5605
Quitman	LA	32.3531	-92.7235
Quitman	MO	40.3733	-95.077
Quitman	MS	32.0415	-88.7205
Quitman	TX	32.794	-95.4455
Qulin	MO	36.5953	-90.2463
Quogue	NY	40.8214	-72.5989
Quonochontaug	RI	41.3451	-71.7047
Rabbit Hash	KY	38.9292	-84.8521
Raceland	KY	38.5374	-82.7387
Raceland	LA	29.7235	-90.6298
Racetrack	MT	46.277	-112.7436
Rachel	NV	37.6414	-115.7681
Rachel	WV	39.519	-80.299
Racine	MN	43.7755	-92.481
Racine	OH	38.9684	-81.9106
Racine	WI	42.7256	-87.8142
Racine	WV	38.1397	-81.6535
Rackerby	CA	39.4261	-121.3542
Radar Base	TX	28.8557	-100.5355
Radcliff	KY	37.8201	-85.9364
Radcliffe	IA	42.3177	-93.4343
Rader Creek	MT	45.8455	-112.316
Radersburg	MT	46.1964	-111.6314
Radford	VA	37.1201	-80.5591
Radisson	NY	43.1825	-76.2992
Radisson	WI	45.7675	-91.2174
Radium	KS	38.1738	-98.8945
Radium Springs	NM	32.4782	-106.9031
Radley	KS	37.4849	-94.762
Radnor	OH	40.3852	-83.1459
Radom	IL	38.2798	-89.1921
Raeford	NC	34.9813	-79.2296
Raemon	NC	34.6171	-79.3463
Raeville	NE	41.8956	-98.0536
Rafael Capó	PR	18.3989	-66.792
Rafael González	PR	18.4254	-66.7844
Rafael Hernández	PR	18.4719	-67.0786
Rafael Pena	TX	26.3009	-98.6409
Raft Island	WA	47.3282	-122.6673
Rafter J Ranch	WY	43.4305	-110.7915
Ragan	NE	40.3108	-99.2896
Ragland	AL	33.7483	-86.1359
Raglesville	IN	38.8023	-86.963
Ragsdale	IN	38.7453	-87.3223
Rahway	NJ	40.6072	-74.2805
Raiford	FL	30.0637	-82.2408
Rail Road Flat	CA	38.3356	-120.5501
Railroad	PA	39.7596	-76.6961
Rainbow	AL	33.9288	-86.0842
Rainbow	AZ	33.873	-109.9763
Rainbow	CA	33.4099	-117.1394
Rainbow Lakes	NJ	40.8741	-74.455
Rainbow Lakes Estates	FL	29.1605	-82.5097
Rainbow Park	FL	29.1654	-82.364
Rainbow Springs	FL	29.0971	-82.442
Rainelle	WV	37.968	-80.7708
Rainier	OR	46.0714	-122.9414
Rainier	WA	46.8917	-122.6865
Rains	SC	34.0942	-79.3214
Rainsburg	PA	39.8957	-78.5173
Rainsville	AL	34.4944	-85.8365
Rainsville	IN	40.414	-87.3157
Raintree Plantation	MO	38.2548	-90.6026
Raisin	CA	36.6033	-119.9092
Rake	IA	43.4806	-93.9197
Raleigh	FL	29.4479	-82.4681
Raleigh	IL	37.8244	-88.5312
Raleigh	MS	32.0347	-89.5257
Raleigh	NC	35.8319	-78.641
Raleigh	ND	46.3571	-101.3054
Raleigh	WV	37.7574	-81.1694
Raleigh Hills	OR	45.4851	-122.7567
Ralls	TX	33.6788	-101.3846
Ralston	IA	42.0419	-94.6293
Ralston	NE	41.2	-96.0378
Ralston	OK	36.5035	-96.7374
Ralston	WY	44.7069	-108.8854
Ramah	CO	39.1214	-104.1673
Ramah	NM	35.1264	-108.5063
Ramapo College of New Jersey	NJ	41.0808	-74.1741
Ramblewood	NJ	39.932	-74.9528
Ramblewood	PA	40.7238	-77.9432
Ramer	TN	35.0719	-88.6149
Ramey	PA	40.8025	-78.4006
Ramireno	TX	27.0129	-99.3775
Ramirez-Perez	TX	26.3165	-98.6933
Ramona	CA	33.0458	-116.8775
Ramona	KS	38.5979	-97.0637
Ramona	OK	36.5376	-95.9263
Ramona	SD	44.1199	-97.2154
Ramos	PR	18.3389	-65.7111
Ramos	TX	26.428	-99.027
Rampart	AK	65.4049	-149.921
Ramsay	MI	46.47	-89.9979
Ramseur	NC	35.7371	-79.6548
Ramsey	IL	39.1457	-89.1103
Ramsey	IN	38.3217	-86.1557
Ramsey	MN	45.26	-93.4522
Ramsey	NJ	41.0613	-74.147
Ramtown	NJ	40.1147	-74.1502
Ranburne	AL	33.5259	-85.339
Ranchester	WY	44.9076	-107.1673
Ranchette Estates	TX	26.4844	-97.822
Ranchettes	WY	41.2188	-104.773
Ranchitos East	TX	27.4907	-99.3667
Ranchitos Las Lomas	TX	27.6346	-99.2365
Ranchitos del Norte	TX	26.4004	-98.8715
Rancho Alegre	TX	27.7393	-98.1027
Rancho Banquete	TX	27.8094	-97.8455
Rancho Calaveras	CA	38.1333	-120.8618
Rancho Chico	TX	28.0242	-97.4966
Rancho Cordova	CA	38.5771	-121.2362
Rancho Cucamonga	CA	34.1303	-117.5661
Rancho Grande	NM	33.682	-108.8582
Rancho Mesa Verde	AZ	32.5944	-114.6551
Rancho Mirage	CA	33.7638	-116.4304
Rancho Mission Viejo	CA	33.514	-117.5618
Rancho Murieta	CA	38.5007	-121.074
Rancho Palos Verdes	CA	33.7385	-118.3697
Rancho San Diego	CA	32.7624	-116.9197
Rancho Santa Fe	CA	33.0258	-117.1981
Rancho Santa Margarita	CA	33.6323	-117.599
Rancho Tehama Reserve	CA	40.004	-122.4283
Rancho Viejo	TX	26.0358	-97.5554
Ranchos Penitas West	TX	27.6745	-99.6035
Ranchos de Taos	NM	36.3619	-105.6016
Rand	WV	38.2816	-81.5654
Randalia	IA	42.8634	-91.8867
Randall	IA	42.237	-93.6026
Randall	KS	39.6416	-98.0456
Randall	MN	46.0887	-94.5007
Randallstown	MD	39.3719	-76.8019
Randleman	NC	35.8159	-79.8077
Randlett	OK	34.1773	-98.4639
Randlett	UT	40.2267	-109.8308
Randolph	IA	40.8731	-95.5647
Randolph	KS	39.4294	-96.7594
Randolph	MA	42.179	-71.0527
Randolph	ME	44.2373	-69.7512
Randolph	MN	44.5266	-93.0206
Randolph	MO	39.1561	-94.4931
Randolph	MS	34.1813	-89.1616
Randolph	NE	42.378	-97.3577
Randolph	NY	42.1623	-78.9797
Randolph	TN	35.5189	-89.8846
Randolph	UT	41.6655	-111.1846
Randolph	VT	43.9263	-72.6664
Randolph	WI	43.5395	-89.0028
Randolph AFB	TX	29.5303	-98.2789
Random Lake	WI	43.5547	-87.9578
Randsburg	CA	35.3687	-117.6603
Rangeley	ME	44.9659	-70.6521
Rangely	CO	40.087	-108.7833
Ranger	GA	34.5013	-84.7111
Ranger	TX	32.4695	-98.6757
Rangerville	TX	26.1074	-97.7366
Ranier	MN	48.6043	-93.3573
Rankin	IL	40.4644	-87.8959
Rankin	PA	40.4134	-79.8838
Rankin	TX	31.2254	-101.9394
Ranlo	NC	35.2899	-81.1292
Ranshaw	PA	40.7856	-76.5174
Ransom	IL	41.1586	-88.6542
Ransom	KS	38.6365	-99.9327
Ransom Canyon	TX	33.5303	-101.6853
Ransomville	NY	43.2396	-78.9129
Ranson corporation	WV	39.3101	-77.883
Rantoul	IL	40.3026	-88.1549
Rantoul	KS	38.5484	-95.1009
Raoul	GA	34.4577	-83.6009
Rapelje	MT	45.972	-109.258
Rapid	MI	44.8384	-85.2898
Rapid	SD	44.0711	-103.2179
Rapid River	MI	45.9264	-86.9743
Rapid Valley	SD	44.0675	-103.1223
Rapids	IL	41.5786	-90.3398
Rapids	NY	43.0976	-78.6441
Rarden	OH	38.9233	-83.242
Raritan	IL	40.6958	-90.8251
Raritan	NJ	40.5713	-74.646
Rarity Bay	TN	35.6348	-84.2537
Ratamosa	TX	26.1993	-97.8446
Ratcliff	AR	35.3069	-93.8886
Rathbun	IA	40.8018	-92.8879
Rathdrum	ID	47.794	-116.8929
Ratliff	OK	34.4524	-97.5174
Raton	NM	36.885	-104.4396
Rattan	OK	34.196	-95.4045
Raub	IN	40.7293	-87.4898
Raubsville	PA	40.6256	-75.2057
Rauchtown	PA	41.1276	-77.2426
Ravalli	MT	47.2813	-114.1644
Ravanna	MO	40.4578	-93.4573
Raven	VA	37.0935	-81.8595
Ravena	NY	42.4755	-73.8112
Ravenden	AR	36.2432	-91.2513
Ravenden Springs	AR	36.3127	-91.2233
Ravenel	SC	32.7763	-80.2319
Ravenna	KY	37.687	-83.9502
Ravenna	MI	43.188	-85.9412
Ravenna	NE	41.0293	-98.8982
Ravenna	OH	41.1616	-81.2421
Ravenna	TX	33.6705	-96.2409
Ravensdale	WA	47.3619	-121.9804
Ravenswood	WV	38.9563	-81.762
Ravensworth	VA	38.8032	-77.2226
Ravenwood	MO	40.3524	-94.6721
Ravia	OK	34.2412	-96.7568
Ravine	PA	40.5686	-76.3937
Ravinia	SD	43.1365	-98.4269
Rawlings	MD	39.5392	-78.8868
Rawlins	WY	41.7851	-107.2247
Rawls Springs	MS	31.3834	-89.3865
Rawson	OH	40.9569	-83.7851
Ray	AL	32.8681	-86.0453
Ray	GA	31.0728	-83.1901
Ray	ND	48.3354	-103.1733
Rayland	OH	40.1834	-80.6918
Rayle	GA	33.7913	-82.9085
Raymer (New Raymer)	CO	40.608	-103.8436
Raymond	IA	42.4694	-92.2297
Raymond	IL	39.3198	-89.5745
Raymond	KS	38.278	-98.4143
Raymond	MN	45.0184	-95.2367
Raymond	MS	32.261	-90.409
Raymond	NE	40.9568	-96.7815
Raymond	NH	43.0356	-71.1755
Raymond	OH	40.3405	-83.4682
Raymond	SD	44.9105	-97.9373
Raymond	WA	46.6837	-123.7395
Raymond	WI	42.7992	-88.0108
Raymond	WV	38.4862	-81.8193
Raymondville	MO	37.3398	-91.8365
Raymondville	TX	26.4757	-97.7777
Raymore	MO	38.8033	-94.4583
Rayne	LA	30.2405	-92.2673
Raynesford	MT	47.2701	-110.7319
Raynham	NC	34.5761	-79.1909
Raynham Center	MA	41.9305	-71.0462
Raysal	WV	37.3422	-81.7727
Raytown	MO	38.9943	-94.4615
Rayville	LA	32.471	-91.7574
Rayville	MO	39.3463	-94.0649
Raywick	KY	37.5623	-85.4363
Rea	MO	40.061	-94.7644
Reader	AR	33.7516	-93.1012
Reader	WV	39.567	-80.7295
Reading	KS	38.5191	-95.9574
Reading	MA	42.5352	-71.1054
Reading	MI	41.8396	-84.7478
Reading	OH	39.2242	-84.4333
Reading	PA	40.3392	-75.9263
Readlyn	IA	42.7037	-92.225
Readsboro	VT	42.7656	-72.9521
Readstown	WI	43.4487	-90.7591
Reagan	OK	34.3441	-96.7134
Realitos	TX	27.4454	-98.5302
Reamstown	PA	40.2124	-76.1176
Reardan	WA	47.6701	-117.8786
Reasnor	IA	41.5789	-93.0229
Rebecca	GA	31.8072	-83.4876
Rebersburg	PA	40.9427	-77.444
Rector	AR	36.2642	-90.2935
Rectortown	VA	38.9211	-77.8569
Red Bank	NJ	40.3487	-74.0665
Red Bank	SC	33.9295	-81.2339
Red Bank	TN	35.1117	-85.2962
Red Banks	MS	34.8347	-89.5634
Red Bay	AL	34.4361	-88.1365
Red Bluff	CA	40.1735	-122.2415
Red Boiling Springs	TN	36.5302	-85.8482
Red Bud	IL	38.2075	-90.0024
Red Butte	WY	42.8062	-106.4346
Red Chute	LA	32.5703	-93.6131
Red Cliff	CO	39.5093	-106.3699
Red Cloud	NE	40.0864	-98.5222
Red Corral	CA	38.4121	-120.6071
Red Creek	NY	43.2479	-76.7229
Red Cross	NC	35.2652	-80.3623
Red Devil	AK	61.7575	-157.3585
Red Dog Mine	AK	68.0644	-162.8669
Red Feather Lakes	CO	40.8095	-105.579
Red Hill	PA	40.3771	-75.4838
Red Hill	SC	33.778	-79.0151
Red Hook	NY	41.9958	-73.8765
Red Jacket	WV	37.6488	-82.1316
Red Lake	AZ	35.3615	-112.1721
Red Lake	MN	47.8699	-95.005
Red Lake Falls	MN	47.8837	-96.2727
Red Level	AL	31.4067	-86.6062
Red Lick	TX	33.4851	-94.1615
Red Lion	PA	39.8986	-76.6077
Red Lodge	MT	45.1933	-109.2501
Red Mesa	AZ	36.9711	-109.3698
Red Oak	IA	41.0141	-95.2244
Red Oak	NC	36.0613	-77.9038
Red Oak	OK	34.9513	-95.0794
Red Oak	TX	32.5096	-96.784
Red Oaks Mill	NY	41.651	-73.8734
Red River	NM	36.7098	-105.4185
Red Rock	AZ	32.5612	-111.374
Red Rock	OK	36.4601	-97.1796
Red Rock	TX	29.9599	-97.4428
Red Rock Ranch	NM	35.4242	-108.0263
Red Springs	NC	34.8061	-79.1811
Red Wing	MN	44.5813	-92.605
Redan	GA	33.7387	-84.1671
Redbird	OK	35.8871	-95.5873
Redbird Smith	OK	35.5639	-95.0241
Redby	MN	47.87	-94.9037
Redcrest	CA	40.3988	-123.9474
Reddell	LA	30.6687	-92.4268
Reddick	FL	29.3687	-82.1976
Reddick	IL	41.0984	-88.2485
Redding	CA	40.5703	-122.3668
Redding	IA	40.6054	-94.3819
Redding Center	CT	41.3067	-73.383
Reddington	IN	39.038	-85.8373
Redfield	AR	34.4393	-92.1885
Redfield	IA	41.5904	-94.1962
Redfield	KS	37.8366	-94.882
Redfield	SD	44.8733	-98.5192
Redfield	TX	31.6791	-94.6629
Redford	NY	44.6065	-73.8089
Redford	TX	29.4337	-104.1776
Redgranite	WI	44.0533	-89.1159
Redings Mill	MO	37.02	-94.5165
Redington Beach	FL	27.8095	-82.8121
Redington Shores	FL	27.8317	-82.8335
Redkey	IN	40.3483	-85.1539
Redland	AL	32.4814	-86.1438
Redland	MD	39.1329	-77.1454
Redland	TX	31.4059	-94.7161
Redlands	CA	34.0535	-117.1705
Redlands	CO	39.085	-108.655
Redmon	IL	39.6448	-87.8615
Redmond	OR	44.2607	-121.1824
Redmond	UT	39.0053	-111.8672
Redmond	WA	47.6779	-122.1153
Redondo Beach	CA	33.8495	-118.4008
Redrock	NM	32.6886	-108.7406
Redstone	CO	39.1803	-107.2383
Redstone	MT	48.8217	-104.9433
Redstone Arsenal	AL	34.6878	-86.6612
Redvale	CO	38.1761	-108.4125
Redwater	MS	32.7928	-89.5534
Redwater	TX	33.3583	-94.2562
Redway	CA	40.1202	-123.8218
Redwood	CA	37.5153	-122.2137
Redwood	MS	32.4735	-90.7969
Redwood	NY	44.2982	-75.8079
Redwood	OR	42.4209	-123.3928
Redwood	TX	29.8098	-97.9093
Redwood Falls	MN	44.5471	-95.1026
Redwood Valley	CA	39.2685	-123.2028
Ree Heights	SD	44.5158	-99.2005
Reece	AL	34.0772	-86.0345
Reed	AR	33.7017	-91.4458
Reed	MI	43.8728	-85.507
Reed Creek	GA	34.4409	-82.9137
Reed Point	MT	45.7071	-109.5473
Reeder	ND	46.1059	-102.9422
Reedley	CA	36.5984	-119.4467
Reeds	MO	37.1165	-94.1682
Reeds Spring	MO	36.7393	-93.3806
Reedsburg	WI	43.5351	-89.9955
Reedsport	OR	43.6989	-124.1119
Reedsville	PA	40.6649	-77.593
Reedsville	WI	44.1525	-87.9518
Reedsville	WV	39.5103	-79.8005
Reedurban	OH	40.7979	-81.4358
Reedy	WV	38.8997	-81.4263
Reeltown	AL	32.5742	-85.8196
Reese	MI	43.4528	-83.6894
Reese	PA	40.4349	-78.3001
Reeseville	WI	43.3062	-88.8445
Reeves	LA	30.5217	-93.0362
Reevesville	SC	33.1973	-80.6417
Reform	AL	33.3783	-88.0173
Refton	PA	39.9511	-76.244
Refugio	TX	28.3074	-97.275
Regal	MN	45.4054	-94.8397
Regan	ND	47.1568	-100.5273
Regency at Monroe	NJ	40.3209	-74.3863
Regent	ND	46.4222	-102.5581
Regina	NM	36.1949	-106.9459
Regino Ramirez	TX	26.488	-98.9338
Register	GA	32.3645	-81.8805
Rehobeth	AL	31.1245	-85.4396
Rehoboth Beach	DE	38.7174	-75.0806
Rehrersburg	PA	40.458	-76.2453
Reid	MD	39.7125	-77.6793
Reid Hope King	TX	25.9213	-97.4148
Reidland	KY	37.0082	-88.527
Reidsville	GA	32.0873	-82.1248
Reidsville	NC	36.3413	-79.6738
Reidville	SC	34.8658	-82.1106
Reiffton	PA	40.3106	-75.8614
Reightown	PA	40.6019	-78.3437
Reile's Acres	ND	46.9291	-96.87
Reinbeck	IA	42.3225	-92.5943
Reinerton	PA	40.5914	-76.5359
Reinholds	PA	40.2709	-76.1236
Reisterstown	MD	39.4541	-76.816
Reklaw	TX	31.8666	-94.9815
Relampago	TX	26.0851	-97.9059
Reliance	SD	43.8804	-99.6012
Reliance	WY	41.6682	-109.1977
Reliez Valley	CA	37.9399	-122.1027
Rembert	SC	34.1037	-80.5305
Rembrandt	IA	42.8257	-95.1656
Remer	MN	47.0569	-93.9126
Remerton	GA	30.8438	-83.3089
Reminderville	OH	41.3272	-81.3974
Remington	IN	40.7694	-87.1297
Remington	OH	39.2292	-84.3229
Remington	VA	38.5346	-77.8082
Remlap	AL	33.807	-86.5939
Remsen	IA	42.8158	-95.9726
Remsen	NY	43.3282	-75.187
Remsenburg-Speonk	NY	40.8162	-72.7058
Remy	OK	35.4614	-94.4996
Rena Lara	MS	34.1588	-90.7749
Renaissance at Monroe	NJ	40.2634	-74.4807
Rendon	TX	32.5797	-97.2365
Rendville	OH	39.6232	-82.0893
Renfrew	PA	40.8066	-79.9623
Renfrow	OK	36.9248	-97.657
Renick	MO	39.3431	-92.4098
Renner Corner	SD	43.6487	-96.7021
Rennerdale	PA	40.4002	-80.1396
Rennert	NC	34.8141	-79.0791
Renningers	PA	40.6497	-76.1484
Reno	NV	39.5491	-119.8499
Reno	OH	39.3742	-81.3905
Reno	TX	32.9488	-97.566
Reno Beach	OH	41.6624	-83.2656
Renova	MS	33.7805	-90.7232
Renovo	PA	41.3278	-77.7672
Rensselaer	IN	40.9396	-87.1687
Rensselaer	MO	39.6698	-91.5404
Rensselaer	NY	42.6457	-73.7325
Rensselaer Falls	NY	44.5908	-75.3198
Rentchler	IL	38.4925	-89.8687
Rentiesville	OK	35.5335	-95.4848
Renton	WA	47.4792	-122.1946
Rentz	GA	32.3829	-82.9918
Renville	MN	44.7908	-95.2048
Renwick	IA	42.8269	-93.9813
Reo	IN	37.9092	-87.1134
Repton	AL	31.4097	-87.2389
Republic	KS	39.9239	-97.8245
Republic	MI	46.4086	-87.988
Republic	MO	37.1686	-93.4131
Republic	OH	41.125	-83.0167
Republic	PA	39.9664	-79.8769
Republic	WA	48.6488	-118.733
Republican	NE	40.0987	-99.2223
Resaca	GA	34.5794	-84.9438
Reserve	KS	39.977	-95.5651
Reserve	LA	30.073	-90.555
Reserve	MT	48.6024	-104.4676
Reserve	NM	33.709	-108.7614
Reserve	WI	45.8231	-91.3652
Reservoir	PA	40.4027	-78.3848
Rest Haven	GA	34.1362	-83.9747
Rest Haven	IL	41.2583	-88.1297
Reston	VA	38.9498	-77.3462
Retreat	TX	32.0484	-96.4769
Retsof	NY	42.8324	-77.8757
Reubens	ID	46.3229	-116.5429
Revere	MA	42.421	-70.9904
Revere	MN	44.2216	-95.3611
Revere	MO	40.4944	-91.6763
Revillo	SD	45.0153	-96.5711
Revloc	PA	40.4914	-78.7637
Rew	PA	41.8992	-78.5388
Rewey	WI	42.8419	-90.3961
Rex	NC	34.8508	-79.0469
Rexburg	ID	43.8229	-111.791
Rexford	KS	39.4704	-100.7439
Rexford	MT	48.8998	-115.1714
Rexland Acres	CA	35.3051	-118.997
Reydon	OK	35.6498	-99.9236
Reyno	AR	36.3609	-90.759
Reynolds	GA	32.5605	-84.0944
Reynolds	IL	41.3318	-90.6722
Reynolds	IN	40.7492	-86.8743
Reynolds	ND	47.6685	-97.106
Reynolds	NE	40.0598	-97.3359
Reynolds Heights	PA	41.3431	-80.4022
Reynoldsburg	OH	39.9613	-82.7889
Reynoldsville	PA	41.0949	-78.8877
Reynoldsville	WV	39.2916	-80.4413
Rhame	ND	46.2346	-103.655
Rheems	PA	40.1257	-76.5706
Rhine	GA	31.9893	-83.2004
Rhinebeck	NY	41.9288	-73.9103
Rhinecliff	NY	41.9244	-73.9411
Rhineland	MO	38.7227	-91.5174
Rhinelander	WI	45.6361	-89.4255
Rhoadesville	VA	38.2708	-77.9316
Rhodell	WV	37.6095	-81.305
Rhodes	IA	41.9278	-93.1837
Rhodes	MT	48.2807	-114.471
Rhodhiss	NC	35.7655	-81.4322
Rhododendron	OR	45.3053	-121.8479
Rhome	TX	33.0789	-97.4932
Rialto	CA	34.1174	-117.3892
Rib Lake	WI	45.3195	-90.2022
Rib Mountain	WI	44.9176	-89.6923
Ribera	NM	35.37	-105.4441
Ricardo	TX	27.4186	-97.8476
Rice	MN	45.7586	-94.2429
Rice	TX	32.2393	-96.4971
Rice Lake	MN	46.9089	-92.1322
Rice Lake	WI	45.482	-91.7458
Rice Tracts	TX	26.0569	-97.6279
Riceboro	GA	31.7244	-81.4423
Rices Landing	PA	39.9449	-79.9982
Riceville	IA	43.3616	-92.5533
Riceville	MT	47.2202	-110.9263
Riceville	PA	41.7793	-79.8046
Riceville	TN	35.3895	-84.6989
Rich Creek	VA	37.3846	-80.8188
Rich Hill	MO	38.0959	-94.3635
Rich Square	NC	36.2739	-77.2839
Richards	MO	37.91	-94.5575
Richards	TX	30.5344	-95.8498
Richardson	TX	32.9723	-96.7081
Richardton	ND	46.8813	-102.3332
Richboro	PA	40.2254	-74.993
Richburg	NY	42.0888	-78.1565
Richburg	SC	34.7166	-81.0196
Richey	MT	47.6439	-105.0696
Richfield	CA	39.9738	-122.1732
Richfield	ID	43.0516	-114.1559
Richfield	IL	39.8141	-91.1158
Richfield	KS	37.2653	-101.7828
Richfield	MN	44.8744	-93.2824
Richfield	NC	35.4725	-80.2595
Richfield	NE	41.1108	-96.0763
Richfield	OH	41.2331	-81.6439
Richfield	PA	40.6837	-77.1237
Richfield	UT	38.7613	-112.093
Richfield	WI	43.2394	-88.234
Richfield Springs	NY	42.8537	-74.9862
Richford	VT	44.994	-72.6694
Richgrove	CA	35.7966	-119.1069
Richland	GA	32.0888	-84.662
Richland	IA	41.1855	-91.9936
Richland	IN	37.9466	-87.1697
Richland	MI	42.3717	-85.4581
Richland	MO	37.8611	-92.3997
Richland	MS	32.2304	-90.1596
Richland	NE	41.4369	-97.2149
Richland	NJ	39.4907	-74.889
Richland	OR	44.7695	-117.1686
Richland	PA	40.3574	-76.2569
Richland	SD	42.7634	-96.6479
Richland	TX	31.9248	-96.4236
Richland	WA	46.2841	-119.294
Richland Center	WI	43.3405	-90.3834
Richland Hills	TX	32.8102	-97.2265
Richland Springs	TX	31.2715	-98.9486
Richlands	NC	34.9002	-77.5428
Richlands	VA	37.088	-81.8104
Richlandtown	PA	40.4725	-75.3212
Richlawn	KY	38.2547	-85.6412
Richmond	CA	37.9523	-122.3606
Richmond	IL	42.4638	-88.3094
Richmond	IN	39.8321	-84.8909
Richmond	KS	38.4003	-95.2519
Richmond	KY	37.7291	-84.2994
Richmond	LA	32.3884	-91.1804
Richmond	ME	44.099	-69.8096
Richmond	MI	42.8106	-82.7522
Richmond	MN	45.4545	-94.5136
Richmond	MO	39.2754	-93.9726
Richmond	OH	40.4329	-80.7719
Richmond	TX	29.5809	-95.7613
Richmond	UT	41.9231	-111.8078
Richmond	VA	37.5314	-77.476
Richmond	VT	44.4057	-73.0015
Richmond Dale	OH	39.2042	-82.8122
Richmond Heights	FL	25.6333	-80.3712
Richmond Heights	MO	38.6309	-90.3332
Richmond Heights	OH	41.5606	-81.5077
Richmond Hill	GA	31.9	-81.311
Richmond West	FL	25.6093	-80.4296
Richmondville	NY	42.6335	-74.5628
Richton	MS	31.3495	-88.9407
Richton Park	IL	41.4802	-87.7425
Richvale	CA	39.4937	-121.7508
Richview	IL	38.3759	-89.1803
Richville	MN	46.5059	-95.6259
Richville	NY	44.4151	-75.3925
Richville	OH	40.7521	-81.4662
Richwood	LA	32.4486	-92.0773
Richwood	NJ	39.716	-75.1725
Richwood	OH	40.4274	-83.2944
Richwood	TX	29.0639	-95.4022
Richwood	WV	38.2224	-80.538
Rickardsville	IA	42.5816	-90.8763
Ricketts	IA	42.128	-95.5749
Rickreall	OR	44.9319	-123.2344
Rico	CO	37.6891	-108.0317
Riddle	OR	42.9542	-123.3645
Riddlesburg	PA	40.1571	-78.2529
Riddleville	GA	32.9027	-82.665
Ridge	NY	40.9038	-72.8859
Ridge Farm	IL	39.8957	-87.652
Ridge Manor	FL	28.4929	-82.1896
Ridge Spring	SC	33.8453	-81.6612
Ridge Wood Heights	FL	27.2863	-82.512
Ridgebury	CT	41.3568	-73.5359
Ridgecrest	CA	35.6285	-117.664
Ridgecrest	FL	27.8894	-82.8063
Ridgecrest	LA	31.6018	-91.5304
Ridgecrest Heights	CA	35.6019	-117.7042
Ridgefield	CT	41.2697	-73.4926
Ridgefield	IL	42.2707	-88.362
Ridgefield	NJ	40.8327	-74.0141
Ridgefield	WA	45.8116	-122.7055
Ridgefield Park	NJ	40.8547	-74.0199
Ridgeland	MS	32.4237	-90.1618
Ridgeland	SC	32.4688	-80.9211
Ridgeland	WI	45.1981	-91.898
Ridgeley	WV	39.6413	-78.7729
Ridgely	MD	38.9529	-75.8827
Ridgely	MO	39.4536	-94.6403
Ridgely	TN	36.2632	-89.4806
Ridgemark	CA	36.8082	-121.3623
Ridgeside	TN	35.0349	-85.247
Ridgetop	TN	36.4037	-86.7677
Ridgeville	AL	34.0569	-86.1029
Ridgeville	IN	40.2916	-85.0286
Ridgeville	SC	33.09	-80.3072
Ridgeville Corners	OH	41.4388	-84.2554
Ridgeway	AK	60.5308	-151.0521
Ridgeway	IA	43.2971	-91.9924
Ridgeway	MO	40.3778	-93.9378
Ridgeway	OH	40.5122	-83.5691
Ridgeway	SC	34.3065	-80.9601
Ridgeway	VA	36.5782	-79.8583
Ridgeway	WI	42.9984	-89.9926
Ridgewood	IL	41.5341	-88.0434
Ridgewood	NJ	40.9816	-74.1135
Ridgewood	OH	39.1899	-84.4344
Ridgway	CO	38.1572	-107.7546
Ridgway	IL	37.7979	-88.2606
Ridgway	PA	41.4319	-78.7271
Ridley Park	PA	39.878	-75.3255
Ridott	IL	42.2968	-89.4771
Riegelsville	PA	40.5954	-75.1975
Riegelwood	NC	34.3401	-78.2204
Rienzi	MS	34.7633	-88.534
Riesel	TX	31.4761	-96.9431
Rifle	CO	39.5376	-107.7703
Rifton	NY	41.8297	-74.038
Rigby	ID	43.6736	-111.9135
Riggins	ID	45.4206	-116.3176
Riggston	IL	39.6946	-90.4233
Riley	IL	42.1929	-88.6287
Riley	IN	39.3898	-87.3002
Riley	KS	39.2992	-96.8278
Rillito	AZ	32.4155	-111.1548
Rimersburg	PA	41.0408	-79.5024
Rimini	MT	46.4922	-112.2498
Rimrock Colony	MT	48.8954	-112.0952
Rinard	IA	42.3396	-94.4849
Rincon	GA	32.2947	-81.2353
Rincon	NM	32.6725	-107.0758
Rincon Valley	AZ	32.11	-110.689
Rincón	PR	18.1499	-66.1569
Riner	VA	37.067	-80.4406
Rineyville	KY	37.7422	-85.9664
Ringgold	GA	34.9137	-85.1215
Ringgold	LA	32.3265	-93.2836
Ringgold	MD	39.7092	-77.5689
Ringgold	TX	33.8143	-97.9424
Ringling	OK	34.1773	-97.5915
Ringo	KS	37.5063	-94.7699
Ringoes	NJ	40.4309	-74.8718
Ringsted	IA	43.2951	-94.5074
Ringtown	PA	40.8565	-76.235
Ringwood	IL	42.3973	-88.3041
Ringwood	NJ	41.104	-74.2711
Ringwood	OK	36.3836	-98.24
Rio	FL	27.2164	-80.2408
Rio	IL	41.1093	-90.3988
Rio	LA	30.6914	-89.8896
Rio	VA	38.0805	-78.4732
Rio	WI	43.4522	-89.2416
Rio Bravo	TX	27.3647	-99.4845
Rio Chiquito	NM	35.9949	-105.9069
Rio Communities	NM	34.6452	-106.7158
Rio Dell	CA	40.4956	-124.1152
Rio Grande	NJ	39.0191	-74.8779
Rio Grande	OH	38.8802	-82.3794
Rio Grande	TX	26.381	-98.8215
Rio Hondo	TX	26.2346	-97.5815
Rio Linda	CA	38.6875	-121.4417
Rio Lucio	NM	36.1922	-105.72
Rio Oso	CA	38.9518	-121.531
Rio Pinar	FL	28.5191	-81.2612
Rio Rancho	NM	35.2851	-106.6989
Rio Rancho Estates	NM	35.3004	-106.7985
Rio Rico	AZ	31.4982	-110.9878
Rio Verde	AZ	33.7266	-111.6758
Rio Vista	CA	38.1767	-121.7034
Rio Vista	TX	32.2345	-97.3748
Rio del Mar	CA	36.9579	-121.8848
Rio en Medio	NM	35.8222	-105.9009
Ripley	CA	33.5238	-114.653
Ripley	IL	40.0252	-90.638
Ripley	MS	34.7324	-88.9435
Ripley	NY	42.2657	-79.7123
Ripley	OH	38.7308	-83.8329
Ripley	OK	36.0158	-96.9038
Ripley	TN	35.7461	-89.5341
Ripley	WV	38.8216	-81.7093
Ripon	CA	37.742	-121.1304
Ripon	WI	43.8436	-88.8379
Rippey	IA	41.9339	-94.2007
Ripplemead	VA	37.3394	-80.693
Ririe	ID	43.6325	-111.7717
Risco	MO	36.5517	-89.8187
Rising	NE	41.1981	-97.2971
Rising Star	TX	32.0976	-98.9665
Rising Sun	IN	38.9537	-84.8533
Rising Sun	MD	39.7014	-76.0602
Rising Sun-Lebanon	DE	39.0999	-75.5063
Risingsun	OH	41.2671	-83.4269
Rison	AR	33.96	-92.1936
Ritchey	MO	36.944	-94.1858
Ritchie	IL	41.2557	-88.1158
Rittman	OH	40.9734	-81.7846
Ritzville	WA	47.1231	-118.3754
Riva	MD	38.9452	-76.5899
Rivanna	VA	37.9953	-78.3788
River Bend	MO	39.1791	-94.3881
River Bend	NC	35.0689	-77.1499
River Bluff	KY	38.3719	-85.604
River Bottom	OK	35.6357	-95.2378
River Edge	NJ	40.9268	-74.0375
River Falls	AL	31.3524	-86.5446
River Falls	WI	44.8604	-92.6253
River Forest	IL	41.8949	-87.8191
River Forest	IN	40.1106	-85.7292
River Grove	IL	41.9243	-87.8379
River Heights	UT	41.7221	-111.8191
River Hills	WI	43.1735	-87.9338
River Oaks	TX	32.7766	-97.3984
River Park	FL	27.3229	-80.3316
River Pines	CA	38.5455	-120.7429
River Point	OR	46.1444	-123.8049
River Ridge	FL	28.2669	-82.6257
River Ridge	LA	29.9586	-90.222
River Road	NC	35.5084	-76.9871
River Road	OR	44.0836	-123.1321
River Road	WA	48.0677	-123.1276
River Rouge	MI	42.2743	-83.1242
River Sioux	IA	41.8024	-96.048
Riverbank	CA	37.726	-120.9448
Riverbend	MT	47.1453	-114.8324
Riverbend	WA	47.4645	-121.7512
Riverdale	CA	36.4304	-119.8672
Riverdale	GA	33.5639	-84.411
Riverdale	IA	41.5373	-90.4636
Riverdale	IL	41.6427	-87.6356
Riverdale	MI	43.3824	-84.8408
Riverdale	ND	47.4968	-101.367
Riverdale	NE	40.7839	-99.1605
Riverdale	NJ	40.9959	-74.3145
Riverdale	UT	41.1731	-112.0023
Riverdale	VA	36.6748	-78.894
Riverdale Park	CA	37.6022	-121.0395
Riverdale Park	MD	38.9667	-76.9271
Rivereno	TX	26.3052	-98.6398
Rivergrove	CA	35.4403	-118.9411
Rivergrove	OR	45.3852	-122.7335
Riverhead	NY	40.9513	-72.6761
Riverland	MN	47.3229	-95.9511
Riverlea	OH	40.0804	-83.025
Riverpoint	WA	47.4797	-121.7124
Rivers	NM	33.6746	-108.7795
Riverside	AL	33.6164	-86.2044
Riverside	CA	33.9381	-117.3932
Riverside	CT	41.0301	-73.5837
Riverside	IA	41.4832	-91.5722
Riverside	ID	43.1966	-112.4356
Riverside	IL	41.831	-87.8159
Riverside	MD	39.4807	-76.2419
Riverside	MO	39.1722	-94.6325
Riverside	NY	40.9051	-72.6717
Riverside	OH	39.7826	-84.1239
Riverside	OR	45.6768	-118.7368
Riverside	PA	40.949	-76.6419
Riverside	TX	30.8483	-95.3989
Riverside	UT	41.8106	-112.1403
Riverside	WA	48.5129	-119.5157
Riverside	WY	41.2154	-106.7813
Riverside Colony	SD	44.4781	-98.1372
Riverton	CT	41.9631	-73.0166
Riverton	IA	40.6869	-95.5686
Riverton	IL	39.8461	-89.5364
Riverton	KS	37.0732	-94.707
Riverton	MN	46.457	-94.0545
Riverton	NE	40.0897	-98.7596
Riverton	NJ	40.0119	-75.0147
Riverton	UT	40.5176	-111.9635
Riverton	WY	43.0263	-108.3813
Rivervale	AR	35.6759	-90.3445
Riverview	AL	31.0613	-87.0775
Riverview	DE	39.0304	-75.5186
Riverview	FL	27.8243	-82.3045
Riverview	MI	42.1735	-83.1984
Riverview	MO	38.7442	-90.2111
Riverview	SC	35.014	-80.9889
Riverview	VA	36.9312	-82.4842
Riverview Colony	MT	48.1827	-111.0319
Riverview Estates	MO	38.7489	-94.5246
Riverview Park	PA	40.3918	-75.9501
Riverwood	IN	40.1013	-85.9667
Riverwood	KY	38.2836	-85.6619
Riverwoods	IL	42.1729	-87.8949
Rives	MO	36.0945	-90.0115
Rives	TN	36.3562	-89.0496
Rivesville	WV	39.5322	-80.1206
Riviera	TX	27.2995	-97.7981
Riviera Beach	FL	26.7814	-80.0761
Riviera Beach	MD	39.1645	-76.5274
Roachdale	IN	39.8492	-86.8005
Roachester	OH	39.3539	-84.0989
Road Runner	TX	33.4843	-97.0848
Roadstown	NJ	39.4432	-75.3168
Roaming Shores	OH	41.6388	-80.8283
Roan Mountain	TN	36.1867	-82.0705
Roann	IN	40.911	-85.9246
Roanoke	AL	33.1453	-85.3695
Roanoke	IL	40.7985	-89.2013
Roanoke	IN	40.9645	-85.3808
Roanoke	LA	30.2355	-92.7481
Roanoke	TX	33.0147	-97.229
Roanoke	VA	37.2785	-79.9582
Roanoke Rapids	NC	36.446	-77.6486
Roaring Spring	PA	40.3348	-78.396
Roaring Springs	TX	33.8992	-100.8561
Rob Roy	IN	40.2414	-87.248
Robards	KY	37.6786	-87.5346
Robbins	CA	38.8669	-121.7071
Robbins	IL	41.6431	-87.7081
Robbins	NC	35.4277	-79.5829
Robbins	TN	36.3537	-84.5839
Robbinsdale	MN	45.0245	-93.3306
Robbinsville	NC	35.3215	-83.8095
Robbinsville Center	NJ	40.22	-74.6302
Robeline	LA	31.6898	-93.3039
Roberdel	NC	34.9791	-79.7479
Robersonville	NC	35.8247	-77.2533
Robert Lee	TX	31.8957	-100.485
Roberta	GA	32.7198	-84.0104
Roberts	ID	43.7205	-112.1289
Roberts	IL	40.6148	-88.1842
Roberts	MT	45.3436	-109.1818
Roberts	WI	44.9619	-92.5477
Robertsdale	AL	30.5571	-87.7047
Robertsdale	PA	40.1832	-78.1153
Robertson	WY	41.1816	-110.4274
Robertsville	NJ	40.3395	-74.2944
Robertsville	OH	40.762	-81.1938
Robeson Extension	PA	40.4672	-78.1996
Robesonia	PA	40.3486	-76.1386
Robie Creek	ID	43.6676	-116.0152
Robin Glen-Indiantown	MI	43.4618	-83.8408
Robinette	WV	37.7849	-81.7841
Robinhood	MS	32.2004	-89.9673
Robins	IA	42.0787	-91.674
Robins AFB	GA	32.61	-83.5829
Robinson	IL	39.0086	-87.7334
Robinson	KS	39.8155	-95.4116
Robinson	ND	47.1421	-99.7813
Robinson	PA	40.4034	-79.1403
Robinson	TX	31.4515	-97.1229
Robinson Mill	CA	39.4856	-121.3202
Robinwood	MD	39.6265	-77.6627
Robstown	TX	27.794	-97.6692
Roby	TX	32.746	-100.3794
Roca	NE	40.6585	-96.6614
Roche Harbor	WA	48.6074	-123.1306
Rochelle	GA	31.9488	-83.4569
Rochelle	IL	41.9191	-89.0637
Rochelle	TX	31.2231	-99.2066
Rocheport	MO	38.9782	-92.5635
Rochester	IA	41.6741	-91.1443
Rochester	IL	39.7458	-89.5665
Rochester	IN	41.0604	-86.1983
Rochester	KY	37.2086	-86.8924
Rochester	MI	42.6866	-83.1197
Rochester	MN	44.0143	-92.4786
Rochester	NH	43.2985	-70.977
Rochester	NY	43.1699	-77.6169
Rochester	OH	41.1241	-82.3063
Rochester	PA	40.7025	-80.2837
Rochester	TX	33.3142	-99.8565
Rochester	VT	43.8704	-72.8036
Rochester	WA	46.8204	-123.0643
Rochester	WI	42.7329	-88.2503
Rochester Hills	MI	42.6635	-83.1592
Rochester Institute of Technology	NY	43.0847	-77.6728
Rock	IL	42.413	-89.471
Rock	KS	37.4418	-97.0071
Rock	MI	46.0686	-87.1617
Rock Cave	WV	38.8404	-80.3375
Rock Creek	AL	33.4772	-87.0812
Rock Creek	MN	45.7647	-92.9035
Rock Creek	OH	41.6604	-80.8545
Rock Creek Park	CO	38.7011	-104.8347
Rock Falls	IA	43.2071	-93.0868
Rock Falls	IL	41.7721	-89.6942
Rock Falls	WI	44.7157	-91.6993
Rock Hall	MD	39.1379	-76.2395
Rock Hill	LA	31.439	-92.5759
Rock Hill	MO	38.6091	-90.3673
Rock Hill	NY	41.6189	-74.5898
Rock Hill	SC	34.9382	-81.0192
Rock House	AZ	33.6307	-110.9411
Rock Island	IL	41.4702	-90.5831
Rock Island	OK	35.1849	-94.4826
Rock Island	TX	29.5138	-96.5671
Rock Island	WA	47.3732	-120.1421
Rock Island Arsenal	IL	41.517	-90.5397
Rock Mills	AL	33.1599	-85.2811
Rock Point	AZ	36.6968	-109.6195
Rock Point	MD	38.2755	-76.8427
Rock Port	MO	40.4109	-95.5331
Rock Rapids	IA	43.4267	-96.1664
Rock Ridge	CT	41.0344	-73.6484
Rock River	WY	41.7317	-105.9751
Rock Spring	GA	34.8147	-85.2389
Rock Springs	NM	35.6188	-108.8345
Rock Springs	WI	43.4787	-89.9269
Rock Springs	WY	41.5947	-109.2209
Rock Valley	IA	43.2026	-96.289
Rockaway	NJ	40.8959	-74.5173
Rockaway Beach	MO	36.703	-93.1582
Rockaway Beach	OR	45.617	-123.9389
Rockbridge	IL	39.2693	-90.2066
Rockbridge	OH	39.5862	-82.5262
Rockcreek	OR	45.5525	-122.8759
Rockdale	IL	41.5049	-88.1248
Rockdale	TX	30.6557	-97.0085
Rockdale	WI	42.97	-89.0306
Rockdale Acres	PA	41.764	-79.9233
Rockfield	IN	40.6416	-86.5731
Rockfish	NC	34.9906	-79.0701
Rockford	AL	32.8969	-86.2083
Rockford	IA	43.0524	-92.9477
Rockford	ID	43.1892	-112.5306
Rockford	IL	42.2588	-89.0646
Rockford	IN	38.9856	-85.8828
Rockford	MI	43.137	-85.5545
Rockford	MN	45.0912	-93.7452
Rockford	OH	40.691	-84.6499
Rockford	TN	35.8397	-83.9353
Rockford	WA	47.4515	-117.1306
Rockford Bay	ID	47.5086	-116.8865
Rockham	SD	44.9043	-98.8234
Rockhill	PA	40.2411	-77.8995
Rockholds	KY	36.8316	-84.1077
Rockingham	GA	31.5419	-82.4177
Rockingham	NC	34.9386	-79.7603
Rocklake	ND	48.7902	-99.2459
Rockland	ID	42.5733	-112.8745
Rockland	ME	44.1239	-69.1305
Rockland	MI	46.7394	-89.1796
Rockland	WI	43.9076	-90.9166
Rockledge	FL	28.3214	-80.7378
Rockledge	PA	40.0823	-75.0898
Rockleigh	NJ	41.0002	-73.9341
Rocklin	CA	38.8069	-121.2497
Rockmart	GA	34.0083	-85.045
Rockport	AR	34.4069	-92.8016
Rockport	IL	39.5391	-91.0127
Rockport	IN	37.8899	-87.0542
Rockport	KY	37.3378	-86.989
Rockport	MA	42.6407	-70.6202
Rockport	TX	28.0476	-97.05
Rockport	WA	48.4847	-121.6075
Rockport Colony	MT	48.0673	-112.4761
Rockport Colony	SD	43.582	-97.8431
Rocksprings	TX	30.0171	-100.2133
Rockton	IL	42.4471	-89.0631
Rockvale	CO	38.3644	-105.1645
Rockvale	MT	45.5187	-108.8713
Rockvale	TN	35.7667	-86.5212
Rockville	AL	31.4058	-87.8442
Rockville	CT	41.8665	-72.4513
Rockville	IN	39.7665	-87.2295
Rockville	MD	39.0837	-77.1556
Rockville	MN	45.466	-94.3189
Rockville	MO	38.0725	-94.0804
Rockville	NE	41.1185	-98.8311
Rockville	SC	32.6028	-80.1914
Rockville	UT	37.1478	-113.0548
Rockville Centre	NY	40.664	-73.638
Rockwall	TX	32.9181	-96.4381
Rockwell	AR	34.4643	-93.1338
Rockwell	IA	42.3981	-94.6289
Rockwell	NC	35.553	-80.4092
Rockwell Place	TX	35.0375	-101.9064
Rockwood	IL	37.8371	-89.6918
Rockwood	MI	42.0703	-83.2417
Rockwood	PA	39.9158	-79.1573
Rockwood	TN	35.8701	-84.6749
Rockwood	VA	37.463	-77.5744
Rocky	OK	35.1564	-99.0596
Rocky Boy West	MT	48.2972	-109.9918
Rocky Boy's Agency	MT	48.261	-109.7746
Rocky Comfort	MO	36.7424	-94.0903
Rocky Ford	CO	38.0499	-103.7221
Rocky Ford	GA	32.6635	-81.8355
Rocky Ford	OK	36.1558	-94.911
Rocky Fork Point	OH	39.1889	-83.4876
Rocky Gap	VA	37.241	-81.1075
Rocky Hill	NJ	40.4003	-74.6389
Rocky Mound	TX	33.0212	-95.0175
Rocky Mount	NC	35.9693	-77.8038
Rocky Mount	VA	37.0044	-79.8848
Rocky Mountain	OK	35.7903	-94.7713
Rocky Point	MT	47.7323	-114.1855
Rocky Point	NC	34.444	-77.8909
Rocky Point	NY	40.9398	-72.9363
Rocky Point	OK	36.0256	-95.3221
Rocky Point	OR	42.4336	-122.1189
Rocky Point	WA	47.5941	-122.6661
Rocky Ridge	OH	41.5304	-83.2134
Rocky Ridge	UT	39.9197	-111.8257
Rocky Ripple	IN	39.8484	-86.1731
Rocky River	OH	41.4731	-81.8538
Rocky Top	TN	36.2249	-84.1548
Rodanthe	NC	35.5925	-75.4664
Rodeo	CA	38.0366	-122.254
Rodeo	NM	31.8397	-109.0266
Roderfield	WV	37.451	-81.7001
Rodessa	LA	32.9736	-93.9972
Rodey	NM	32.6538	-107.1357
Rodman	IA	43.0266	-94.5274
Rodman	NY	43.8517	-75.9421
Rodney	DE	39.1283	-75.5397
Rodney	IA	42.2045	-95.9507
Rodriguez Camp	CA	35.809	-119.1388
Rodríguez Hevia	PR	18.202	-66.1822
Roe	AR	34.6311	-91.386
Roebling	NJ	40.1172	-74.7778
Roebuck	SC	34.879	-81.9644
Roeland Park	KS	39.0359	-94.6374
Roessleville	NY	42.6969	-73.7955
Roeville	FL	30.6851	-86.9922
Roff	OK	34.6289	-96.8415
Rogers	AR	36.3181	-94.1523
Rogers	MI	45.4177	-83.8048
Rogers	MN	45.1838	-93.5717
Rogers	ND	47.074	-98.2031
Rogers	NE	41.4643	-96.9158
Rogers	OH	40.7897	-80.6275
Rogers	TX	30.9292	-97.2297
Rogersville	AL	34.8277	-87.2841
Rogersville	MO	37.1148	-93.0747
Rogersville	PA	39.8808	-80.2692
Rogersville	TN	36.4083	-83.0042
Rogue River	OR	42.4355	-123.1682
Rohnert Park	CA	38.3476	-122.7009
Rohrerstown	PA	40.0523	-76.3597
Rohrersville	MD	39.4349	-77.6655
Rohrsburg	PA	41.1302	-76.4253
Roland	AR	34.9022	-92.5175
Roland	IA	42.166	-93.503
Roland	OK	35.4141	-94.5149
Rolesville	NC	35.9246	-78.4615
Rolette	ND	48.6609	-99.8417
Rolfe	IA	42.8132	-94.5319
Roll	IN	40.553	-85.3934
Rolla	KS	37.1179	-101.6318
Rolla	MO	37.9459	-91.7612
Rolla	ND	48.8436	-99.6094
Rolland Colony	SD	44.3437	-96.5923
Rolling Fields	KY	38.2689	-85.6708
Rolling Fork	MS	32.9073	-90.8769
Rolling Hills	CA	33.76	-118.3472
Rolling Hills	KY	38.2825	-85.5784
Rolling Hills	WY	42.9036	-105.8434
Rolling Hills Estates	CA	33.7784	-118.3274
Rolling Meadows	IL	42.0749	-88.0254
Rolling Prairie	IN	41.6745	-86.6199
Rollingstone	MN	44.0994	-91.8186
Rollingwood	CA	37.9653	-122.3306
Rollingwood	TX	30.2736	-97.7868
Rollins	MT	47.9105	-114.1949
Rollinsville	CO	39.9232	-105.5135
Roma	TX	26.4147	-99.0039
Roman Forest	TX	30.182	-95.1523
Romancoke	MD	38.8918	-76.3608
Rome	GA	34.2661	-85.1861
Rome	IA	40.9822	-91.6812
Rome	IL	40.8774	-89.5132
Rome	IN	41.4894	-85.3588
Rome	NY	43.226	-75.4895
Rome	PA	41.858	-76.3411
Rome	WI	42.9853	-88.6499
Rome (Stout)	OH	38.6662	-83.3781
Romeo	CO	37.1718	-105.9854
Romeo	MI	42.8046	-83.0026
Romeoville	IL	41.6279	-88.1012
Romeville	LA	30.0687	-90.8274
Romney	IN	40.2537	-86.9049
Romney	WV	39.3445	-78.7558
Romoland	CA	33.7648	-117.1571
Romulus	MI	42.2236	-83.366
Romulus	NY	42.7518	-76.8351
Ronald	WA	47.2338	-121.0335
Ronan	MT	47.529	-114.1009
Ronceverte	WV	37.7511	-80.4698
Ronco	PA	39.868	-79.9228
Ronda	NC	36.2217	-80.9432
Rondo	AR	34.6574	-90.8208
Ronkonkoma	NY	40.8035	-73.1245
Ronks	PA	40.0284	-76.1761
Ronneby	MN	45.6853	-93.8601
Roodhouse	IL	39.4841	-90.374
Roopville	GA	33.4566	-85.1304
Roosevelt	AZ	33.6574	-111.1271
Roosevelt	MN	48.807	-95.101
Roosevelt	NJ	40.2207	-74.4702
Roosevelt	NY	40.6794	-73.5834
Roosevelt	OK	34.8483	-99.0223
Roosevelt	UT	40.2877	-109.988
Roosevelt	WA	45.7331	-120.2366
Roosevelt Estates	AZ	33.6202	-110.9998
Roosevelt Gardens	FL	26.1407	-80.1809
Roosevelt Park	MI	43.1981	-86.2733
Roots	PA	40.6137	-78.3652
Roper	NC	35.8786	-76.6171
Ropesville	TX	33.4133	-102.1551
Rosa	AL	33.9928	-86.5003
Rosa Sánchez	PR	18.0618	-65.9136
Rosalia	KS	37.8158	-96.625
Rosalia	WA	47.2363	-117.3765
Rosalie	NE	42.0573	-96.5128
Rosamond	CA	34.8656	-118.2148
Rosanky	TX	29.9533	-97.3119
Rosaryville	MD	38.7676	-76.8281
Rosburg	WA	46.3081	-123.6435
Roscoe	IL	42.4256	-89.0095
Roscoe	MN	45.4323	-94.6365
Roscoe	MO	37.9766	-93.8175
Roscoe	MT	45.3518	-109.4933
Roscoe	NE	41.1316	-101.5852
Roscoe	NY	41.9407	-74.9131
Roscoe	PA	40.0782	-79.864
Roscoe	SD	45.4501	-99.3367
Roscoe	TX	32.4419	-100.5322
Roscommon	MI	44.4883	-84.5899
Rose	MI	44.4211	-84.1154
Rose	OK	36.2124	-95.0381
Rose	TX	30.1065	-94.0502
Rose Bud	AR	35.3212	-92.0765
Rose Creek	MN	43.6045	-92.8289
Rose Farm	OH	39.7364	-82.0775
Rose Hill	IA	41.3204	-92.4636
Rose Hill	IL	39.1043	-88.1499
Rose Hill	KS	37.5703	-97.136
Rose Hill	NC	34.826	-78.0259
Rose Hill	VA	38.7869	-77.1088
Rose Hill Acres	TX	30.1917	-94.1921
Rose Hills	CA	34.009	-118.0419
Rose Lodge	OR	45.0187	-123.8882
Rose Valley	PA	39.8948	-75.3852
Roseau	MN	48.8444	-95.7625
Roseboro	NC	34.9557	-78.5141
Rosebud	MO	38.3848	-91.403
Rosebud	MT	46.2698	-106.4541
Rosebud	PA	40.7493	-78.5459
Rosebud	SD	43.2387	-100.815
Rosebud	TX	31.0757	-96.9745
Roseburg	OR	43.2236	-123.352
Roseburg North	OR	43.2696	-123.3475
Rosebush	MI	43.704	-84.7637
Rosedale	CA	35.3886	-119.2057
Rosedale	IN	39.6225	-87.2816
Rosedale	LA	30.4429	-91.4601
Rosedale	MD	39.3272	-76.5084
Rosedale	MS	33.8602	-91.0435
Rosedale	NM	32.7647	-108.2435
Rosedale	OK	34.9189	-97.1851
Rosedale	WA	47.3413	-122.6325
Rosedale Colony	SD	43.6267	-97.8753
Roseland	FL	27.8353	-80.4882
Roseland	IN	41.7176	-86.2506
Roseland	KS	37.2805	-94.8438
Roseland	LA	30.7639	-90.5106
Roseland	NE	40.4697	-98.5587
Roseland	NJ	40.8217	-74.3101
Roseland	OH	40.7863	-82.5472
Roselawn	IN	41.1569	-87.2928
Roselle	IL	41.9802	-88.0859
Roselle	NJ	40.6522	-74.2602
Roselle Park	NJ	40.6653	-74.2666
Rosemead	CA	34.0689	-118.0827
Rosemont	CA	38.5477	-121.3554
Rosemont	IL	41.989	-87.8717
Rosemont	MD	39.3337	-77.6228
Rosemont	PA	40.0306	-75.327
Rosemount	MN	44.7458	-93.0689
Rosemount	OH	38.7739	-82.975
Rosenberg	TX	29.5499	-95.8214
Rosendale	MO	40.0407	-94.8232
Rosendale	NY	41.8491	-74.0736
Rosendale	WI	43.8089	-88.6712
Rosenhayn	NJ	39.4787	-75.138
Rosepine	LA	30.9245	-93.2885
Roseto	PA	40.8782	-75.2203
Roseville	CA	38.7703	-121.3196
Roseville	IA	43.0254	-92.8082
Roseville	IL	40.7307	-90.6638
Roseville	MI	42.5076	-82.9366
Roseville	MN	45.0156	-93.1538
Roseville	OH	39.8065	-82.0756
Roseville	PA	41.8637	-76.9576
Rosewood	OH	40.2174	-83.9634
Rosewood Heights	IL	38.8878	-90.0732
Rosharon	TX	29.35	-95.4531
Rosholt	SD	45.8662	-96.7318
Rosholt	WI	44.6302	-89.3052
Rosiclare	IL	37.4256	-88.3523
Rosine	KY	37.455	-86.7364
Rosita	TX	28.6255	-100.4278
Roslyn	NY	40.7998	-73.6504
Roslyn	PA	40.1311	-75.1374
Roslyn	SD	45.4966	-97.4927
Roslyn	WA	47.27	-121.1412
Roslyn Estates	NY	40.7937	-73.6612
Roslyn Harbor	NY	40.8112	-73.6406
Roslyn Heights	NY	40.7787	-73.6396
Rosman	NC	35.1458	-82.8202
Ross	CA	37.9638	-122.5616
Ross	IN	41.5351	-87.3754
Ross	ND	48.3128	-102.5435
Ross	OH	39.3139	-84.6601
Ross	TX	31.7276	-97.1129
Ross Corner	NJ	41.1281	-74.7136
Rossburg	OH	40.2802	-84.6383
Rosser	TX	32.4583	-96.4519
Rossford	OH	41.5776	-83.5722
Rossie	IA	43.0137	-95.1886
Rossiter	PA	40.9008	-78.9359
Rosslyn Farms	PA	40.4224	-80.0885
Rossmoor	CA	33.7887	-118.0803
Rossmoor	NJ	40.3347	-74.4701
Rossmore	WV	37.8046	-81.993
Rossmoyne	OH	39.2153	-84.3888
Rosston	AR	33.588	-93.2869
Rosston	OK	36.8129	-99.9327
Rossville	GA	34.9758	-85.2896
Rossville	IL	40.3815	-87.6699
Rossville	IN	40.4196	-86.5958
Rossville	KS	39.1358	-95.9496
Rossville	MD	39.3566	-76.4779
Rossville	TN	35.038	-89.5417
Roswell	GA	34.0395	-84.3509
Roswell	NM	33.3734	-104.5294
Roswell	OH	40.4759	-81.3479
Roswell	SD	44.006	-97.6975
Rotan	TX	32.854	-100.4655
Rote	PA	41.078	-77.4115
Rothbury	MI	43.5184	-86.3614
Rothsay	MN	46.4731	-96.2842
Rothschild	WI	44.8737	-89.6197
Rothsville	PA	40.1531	-76.2478
Rothville	MO	39.6547	-93.0611
Rotonda	FL	26.8851	-82.2779
Rotterdam	NY	42.7794	-73.9601
Rougemont	NC	36.2134	-78.9109
Rough Rock	AZ	36.4095	-109.8684
Rough and Ready	CA	39.234	-121.138
Roulette	PA	41.7768	-78.1551
Round Hill	NV	38.9965	-119.9175
Round Hill	VA	39.1315	-77.7672
Round Lake	IL	42.3432	-88.1021
Round Lake	MN	43.5372	-95.4719
Round Lake	NY	42.9377	-73.7957
Round Lake Beach	IL	42.3824	-88.0807
Round Lake Heights	IL	42.3846	-88.1059
Round Lake Park	IL	42.3407	-88.0812
Round Mountain	CA	40.7975	-121.938
Round Mountain	TX	30.3943	-98.3612
Round Rock	AZ	36.5043	-109.4632
Round Rock	TX	30.5268	-97.6601
Round Top	NY	42.2607	-74.0313
Round Top	TX	30.064	-96.6959
Round Valley	AZ	34.1878	-111.3018
Round Valley	CA	37.4142	-118.5723
Roundup	MT	46.4483	-108.5397
Rouse	CA	37.6195	-121.0084
Rouses Point	NY	44.9912	-73.3637
Rouseville	PA	41.4685	-79.6812
Route 7 Gateway	CT	41.3188	-73.4754
Rouzerville	PA	39.7341	-77.528
Rover	AR	34.9518	-93.409
Rowan	IA	42.7399	-93.5503
Rowe	NM	35.4922	-105.6715
Rowena	OR	45.6701	-121.2749
Rowena	SD	43.5191	-96.5562
Rowena	TX	31.6442	-100.0481
Rowes Run	PA	40.0089	-79.8177
Rowesville	SC	33.3722	-80.8362
Rowland	NC	34.5361	-79.2929
Rowland Heights	CA	33.9703	-117.8906
Rowlesburg	WV	39.3488	-79.6767
Rowlett	TX	32.9159	-96.5486
Rowley	IA	42.3685	-91.8443
Rowley	MA	42.718	-70.8669
Roxana	IL	38.832	-90.0474
Roxboro	NC	36.3946	-78.9773
Roxborough Park	CO	39.4506	-105.0741
Roxbury	KS	38.5505	-97.4277
Roxie	MS	31.5077	-91.071
Roxobel	NC	36.2015	-77.2398
Roxton	TX	33.5456	-95.7249
Roy	MT	47.3343	-108.96
Roy	NM	35.9451	-104.1963
Roy	UT	41.1715	-112.0485
Roy	WA	46.9899	-122.541
Roy Lake	MN	47.3168	-95.5387
Royal	IA	43.0644	-95.2837
Royal	IL	40.1931	-87.9719
Royal	NE	42.3329	-98.125
Royal	WA	46.9019	-119.6207
Royal Center	IN	40.8643	-86.5
Royal Hawaiian Estates	HI	19.4412	-155.184
Royal Kunia	HI	21.4053	-158.0318
Royal Lakes	IL	39.1133	-89.9585
Royal Oak	MI	42.5078	-83.1539
Royal Palm Beach	FL	26.699	-80.2276
Royal Palm Estates	FL	26.6817	-80.1328
Royal Pines	NC	35.4788	-82.5023
Royalton	IL	37.8776	-89.1136
Royalton	MN	45.8303	-94.2926
Royalton	PA	40.1858	-76.724
Royer	PA	40.4223	-78.2723
Royersford	PA	40.1863	-75.5389
Royerton	IN	40.265	-85.3733
Royse	TX	32.9797	-96.3164
Royston	GA	34.2858	-83.1118
Rozel	KS	38.1954	-99.4033
Rubicon	WI	43.3372	-88.4526
Ruby	AK	64.7233	-155.5005
Ruby	MI	43.0329	-82.6118
Ruby	NY	42.0143	-74.0094
Ruby	SC	34.7482	-80.1791
Ruch	OR	42.2314	-123.0403
Ruckersville	VA	38.2281	-78.3775
Rudd	IA	43.1263	-92.9047
Rudolph	OH	41.2966	-83.664
Rudolph	WI	44.4972	-89.8018
Rudy	AR	35.5275	-94.2404
Rudyard	MT	48.5599	-110.5501
Ruffin	NC	36.4382	-79.5334
Rufus	OR	45.689	-120.7461
Rugby	ND	48.3654	-99.9902
Ruhenstroth	NV	38.8913	-119.6833
Ruidoso	NM	33.3495	-105.6688
Ruidoso Downs	NM	33.3312	-105.5968
Rule	TX	33.1819	-99.8933
Ruleville	MS	33.7249	-90.5503
Rulo	NE	40.0517	-95.4306
Ruma	IL	38.1306	-90.0003
Rumford	ME	44.5448	-70.5602
Rumsey	CA	38.8933	-122.2436
Rumson	NJ	40.3621	-74.0045
Runaway Bay	TX	33.1754	-97.8748
Runge	TX	28.8863	-97.7131
Runnells	IA	41.514	-93.3601
Runnelstown	MS	31.3778	-89.1143
Runnemede	NJ	39.8534	-75.0755
Running Springs	CA	34.2114	-117.1046
Running Water	SD	42.7822	-97.9817
Running Y Ranch	OR	42.2733	-121.875
Runville	PA	40.9573	-77.8334
Rupert	ID	42.6189	-113.674
Rupert	PA	40.9755	-76.4816
Rupert	WV	37.9648	-80.6868
Rural Hall	NC	36.2245	-80.2969
Rural Hill	TN	36.1183	-86.5147
Rural Retreat	VA	36.9051	-81.2772
Rural Valley	PA	40.7991	-79.3149
Rush	MN	45.6874	-92.9653
Rush Center	KS	38.4649	-99.3108
Rush Hill	MO	39.21	-91.7252
Rush Springs	OK	34.7789	-97.9573
Rush Valley	UT	40.3613	-112.4506
Rushford	MN	43.8046	-91.7856
Rushford	NY	42.3893	-78.2526
Rushmere	VA	37.0714	-76.6708
Rushmore	MN	43.6197	-95.799
Rushsylvania	OH	40.4613	-83.6712
Rushville	IL	40.12	-90.5665
Rushville	IN	39.6186	-85.4458
Rushville	MO	39.5874	-95.0238
Rushville	NE	42.7134	-102.4666
Rushville	NY	42.7612	-77.228
Rushville	OH	39.7644	-82.4303
Rusk	TX	31.7978	-95.1488
Ruskin	FL	27.7068	-82.4222
Ruskin	NE	40.144	-97.867
Ruso	ND	47.8373	-100.9343
Russell	AR	35.3621	-91.5099
Russell	GA	33.979	-83.6923
Russell	IA	40.9804	-93.2011
Russell	KS	38.8875	-98.8514
Russell	KY	38.513	-82.696
Russell	MA	42.2039	-72.8619
Russell	MN	44.3204	-95.944
Russell	PA	41.9374	-79.1403
Russell Gardens	NY	40.7809	-73.7255
Russell Springs	KS	38.9128	-101.1757
Russell Springs	KY	37.0507	-85.0805
Russells Point	OH	40.4674	-83.8935
Russellton	PA	40.6081	-79.8401
Russellville	AL	34.5057	-87.7281
Russellville	AR	35.2763	-93.1387
Russellville	IL	38.8186	-87.5301
Russellville	IN	39.857	-86.9832
Russellville	KY	36.8395	-86.8956
Russellville	MO	38.5123	-92.4392
Russellville	OH	38.8673	-83.7878
Russellville	SC	33.397	-79.9637
Russellville	TN	36.258	-83.1968
Russia	OH	40.234	-84.4067
Russian Mission	AK	61.7787	-161.3629
Russiaville	IN	40.4189	-86.2728
Rustburg	VA	37.2722	-79.1001
Rustic Acres Colony	SD	43.8698	-97.099
Ruston	LA	32.533	-92.6353
Ruston	WA	47.298	-122.5118
Rutgers University-Busch Campus	NJ	40.5196	-74.4675
Rutgers University-Livingston Campus	NJ	40.5177	-74.4448
Ruth	CA	40.2938	-123.3483
Ruth	NC	35.3824	-81.9448
Ruth	NV	39.2793	-114.99
Rutherford	CA	38.4589	-122.4288
Rutherford	NJ	40.8203	-74.106
Rutherford	PA	40.2696	-76.7678
Rutherford	TN	36.1221	-88.9929
Rutherford College	NC	35.7516	-81.527
Rutherfordton	NC	35.3641	-81.9613
Ruthton	MN	44.1775	-96.1034
Ruthven	IA	43.1301	-94.8987
Ruthville	ND	48.3708	-101.3002
Rutland	IA	42.7614	-94.2952
Rutland	IL	40.9838	-89.0413
Rutland	MA	42.3715	-71.9577
Rutland	ND	46.0543	-97.5068
Rutland	OH	39.0413	-82.1286
Rutland	VT	43.6097	-72.9778
Rutledge	AL	31.7241	-86.302
Rutledge	GA	33.6257	-83.6097
Rutledge	MN	46.2559	-92.8782
Rutledge	MO	40.314	-92.0876
Rutledge	PA	39.9009	-75.3274
Rutledge	TN	36.2744	-83.5327
Ryan	IA	42.3523	-91.4849
Ryan	OK	34.0214	-97.9542
Ryan Park	WY	41.3132	-106.4896
Ryder	ND	47.9212	-101.6704
Ryderwood	WA	46.3749	-123.0442
Rye	AR	33.7505	-91.9985
Rye	AZ	34.0978	-111.3543
Rye	CO	37.9213	-104.9319
Rye	NY	40.9447	-73.6864
Rye Brook	NY	41.03	-73.6864
Ryegate	MT	46.2984	-109.2537
Ryland Heights	KY	38.9803	-84.4322
Río Blanco	PR	18.2123	-65.793
Río Cañas Abajo	PR	18.0397	-66.4682
Río Grande	PR	18.3789	-65.8389
Río Lajas	PR	18.3965	-66.2635
S.N.P.J.	PA	40.929	-80.4962
SUNY Oswego	NY	43.4563	-76.5419
Sabana	PR	18.4643	-66.3517
Sabana Eneas	PR	18.081	-67.0852
Sabana Grande	PR	18.0826	-66.964
Sabana Hoyos	PR	18.4213	-66.6084
Sabana Seca	PR	18.4273	-66.1809
Sabattus	ME	44.1201	-70.1038
Sabetha	KS	39.9102	-95.7928
Sabillasville	MD	39.6994	-77.4573
Sabin	MN	46.7814	-96.6542
Sabina	OH	39.4909	-83.6353
Sabinal	TX	29.3213	-99.4695
Sabinsville	PA	41.8671	-77.528
Sabula	IA	42.0702	-90.1825
Sac	IA	42.422	-94.9974
Sacate	AZ	33.1399	-111.9776
Sacaton	AZ	33.0775	-111.7629
Sacaton Flats	AZ	33.0566	-111.661
Sachse	TX	32.969	-96.5795
Sackets Harbor	NY	43.9383	-76.1129
Saco	ME	43.528	-70.4196
Saco	MT	48.4571	-107.3413
Sacramento	CA	38.5677	-121.4682
Sacramento	KY	37.4166	-87.2679
Sacramento	NM	32.7845	-105.5651
Sacred Heart	MN	44.7817	-95.3507
Sacred Heart University	CT	41.2215	-73.2442
Saddle Butte	MT	48.5234	-109.6449
Saddle Ridge	CO	40.3131	-103.8023
Saddle River	NJ	41.0237	-74.0926
Saddle Rock	NY	40.7944	-73.7493
Saddle Rock Estates	NY	40.7939	-73.7415
Saddlebrooke	AZ	32.5564	-110.8747
Saddlebrooke	MO	36.8256	-93.2034
Sadieville	KY	38.3878	-84.5513
Sadler	TX	33.6801	-96.8469
Sadorus	IL	39.9669	-88.3451
Sadsburyville	PA	39.9823	-75.8939
Saegertown	PA	41.7146	-80.1309
Safety Harbor	FL	28.0063	-82.6978
Safford	AZ	32.8333	-109.6974
Sag Harbor	NY	40.9943	-72.2885
Sagamore	MA	41.7828	-70.5321
Sagamore	PA	40.7814	-79.231
Sagaponack	NY	40.9309	-72.2687
Sagar	NM	35.2474	-108.7671
Sage	CA	33.5941	-116.9104
Sage Creek Colony	MT	48.9288	-110.9722
Sageville	IA	42.5495	-90.7064
Saginaw	MI	43.4199	-83.9502
Saginaw	MO	37.0244	-94.4752
Saginaw	PA	40.065	-76.6711
Saginaw	TX	32.8656	-97.3652
Saguache	CO	38.0863	-106.1411
Sahuarita	AZ	31.9322	-110.9654
Sail Harbor	CT	41.5242	-73.4642
Sailor Springs	IL	38.7645	-88.3602
Saks	AL	33.7114	-85.8537
Salado	AR	35.6954	-91.5923
Salado	TX	30.9484	-97.5283
Salamanca	NY	42.1647	-78.7413
Salamatof	AK	60.6042	-151.3113
Salamonia	IN	40.386	-84.8649
Salcha	AK	64.5341	-146.8836
Sale	GA	31.2629	-84.0208
Sale Creek	TN	35.3864	-85.0824
Salem	AR	34.6309	-92.5615
Salem	GA	32.7586	-84.1936
Salem	IA	40.8522	-91.6207
Salem	IL	38.6275	-88.9594
Salem	IN	38.6046	-86.0975
Salem	KY	37.2647	-88.2412
Salem	MA	42.4992	-70.8982
Salem	MO	37.6396	-91.5349
Salem	NC	35.6997	-81.7003
Salem	NE	40.0769	-95.7285
Salem	NJ	39.5682	-75.4726
Salem	NM	32.7121	-107.2056
Salem	NY	43.1727	-73.3266
Salem	OH	40.9046	-80.8489
Salem	OR	44.9239	-123.023
Salem	SC	34.8879	-82.9752
Salem	SD	43.7228	-97.3893
Salem	UT	40.0553	-111.6674
Salem	VA	37.2853	-80.0552
Salem	WV	39.2849	-80.5645
Salem Heights	OH	39.0658	-84.384
Salem Lakes	WI	42.5365	-88.1332
Salemburg	NC	35.0152	-78.5028
Salesville	AR	36.2391	-92.2775
Salesville	OH	39.9741	-81.3366
Salida	CA	37.7091	-121.0848
Salida	CO	38.5299	-105.9979
Salida del Sol Estates	TX	26.3257	-98.4469
Salina	KS	38.8131	-97.6145
Salina	OK	36.2916	-95.1554
Salina	UT	38.9388	-111.8652
Salinas	CA	36.6902	-121.6338
Salinas	PR	17.9779	-66.2962
Saline	IN	39.3666	-87.1323
Saline	LA	32.1631	-92.9768
Saline	MI	42.1747	-83.7771
Salineville	OH	40.6207	-80.8344
Salineño	TX	26.5176	-99.1121
Salineño North	TX	26.5272	-99.095
Salisbury	MA	42.8311	-70.8471
Salisbury	MD	38.3753	-75.5859
Salisbury	MO	39.4233	-92.8024
Salisbury	NC	35.6655	-80.4889
Salisbury	NY	40.7458	-73.5603
Salisbury	PA	39.7535	-79.0844
Salisbury Center	NY	43.1417	-74.7759
Salisbury Mills	NY	41.4323	-74.1063
Salix	IA	42.3119	-96.2922
Salix	PA	40.2964	-78.7593
Salladasburg	PA	41.2808	-77.2318
Salley	SC	33.5669	-81.3037
Sallis	MS	33.0216	-89.7647
Sallisaw	OK	35.4604	-94.8066
Salmon	ID	45.1744	-113.8948
Salmon Brook	CT	41.9575	-72.7919
Salmon Creek	CA	38.3462	-123.0593
Salmon Creek	WA	45.7099	-122.6632
Salome	AZ	33.7778	-113.606
Salona	PA	41.0873	-77.4537
Salt Creek	CO	38.2407	-104.5866
Salt Creek Commons	IN	41.5111	-87.1411
Salt Lake	UT	40.7769	-111.931
Salt Lick	KY	38.1195	-83.6157
Salt Point	NY	41.8078	-73.788
Salt Rock	WV	38.3301	-82.2127
Saltaire	NY	40.6381	-73.1947
Saltese	MT	47.4114	-115.5121
Saltillo	IN	38.6652	-86.2975
Saltillo	MS	34.3803	-88.6962
Saltillo	PA	40.2118	-78.0062
Saltillo	TN	35.3805	-88.2536
Salton	CA	33.2994	-115.9609
Salton Sea Beach	CA	33.3759	-116.0115
Saltsburg	PA	40.4846	-79.4482
Saltville	VA	36.8759	-81.7629
Saluda	NC	35.2375	-82.3469
Saluda	SC	34.0012	-81.7716
Saluda	VA	37.6053	-76.5938
Salunga	PA	40.0929	-76.4282
Salvisa	KY	37.9255	-84.8632
Salvo	NC	35.5485	-75.4682
Salyer	CA	40.8768	-123.5735
Salyersville	KY	37.7419	-83.0636
Sam Rayburn	TX	31.0773	-94.0255
Samak	UT	40.6389	-111.2413
Samburg	TN	36.3817	-89.3524
Sammamish	WA	47.5943	-122.0381
Sammons Point	IL	41.0324	-87.8583
Sammy Martinez	TX	26.4329	-98.7513
Samnorwood	TX	35.0501	-100.2814
Samoa	CA	40.8146	-124.1892
Samoset	FL	27.4764	-82.543
Sams Corner	OK	36.1983	-95.2167
Samson	AL	31.1124	-86.0467
Samsula-Spruce Creek	FL	29.0516	-81.0625
San Acacia	NM	34.2549	-106.9023
San Acacio	CO	37.2086	-105.5666
San Andreas	CA	38.1927	-120.6732
San Angelo	TX	31.4411	-100.4505
San Anselmo	CA	37.9821	-122.5699
San Antonio	FL	28.3399	-82.2786
San Antonio	NM	33.9162	-106.87
San Antonio	PR	18.4471	-66.2994
San Antonio	TX	29.4628	-98.5246
San Antonio Heights	CA	34.1564	-117.6587
San Antonito	NM	35.1575	-106.3475
San Ardo	CA	36.0237	-120.9073
San Augustine	TX	31.5299	-94.1109
San Benito	TX	26.1294	-97.644
San Bernardino	CA	34.1411	-117.2946
San Bruno	CA	37.6256	-122.4314
San Buenaventura (Ventura)	CA	34.2678	-119.2542
San Carlos	AZ	33.3446	-110.4777
San Carlos	CA	37.499	-122.2676
San Carlos	TX	26.2957	-98.0631
San Carlos I	TX	27.49	-99.3729
San Carlos II	TX	27.4896	-99.3686
San Carlos Park	FL	26.4767	-81.8198
San Castle	FL	26.5651	-80.0611
San Clemente	CA	33.4491	-117.6131
San Cristobal	NM	36.6101	-105.6318
San Diego	CA	32.815	-117.1356
San Diego	TX	27.7609	-98.2389
San Diego Country Estates	CA	33.0094	-116.7873
San Dimas	CA	34.108	-117.8085
San Elizario	TX	31.5784	-106.262
San Felipe	TX	29.7946	-96.1059
San Felipe Pueblo	NM	35.4383	-106.4132
San Fernando	CA	34.2887	-118.4362
San Fernando	TX	26.4033	-98.8351
San Fidel	NM	35.1026	-107.5975
San Francisco	CA	37.7272	-123.0322
San Gabriel	CA	34.0946	-118.0985
San Germán	PR	18.083	-67.046
San Geronimo	CA	38.0067	-122.6633
San Ildefonso Pueblo	NM	35.8883	-106.1292
San Isidro	PR	18.3921	-65.8843
San Isidro	TX	26.7136	-98.4479
San Jacinto	CA	33.7989	-116.9959
San Joaquin	CA	36.6056	-120.1899
San Jon	NM	35.1113	-103.3363
San Jose	AZ	32.818	-109.5948
San Jose	CA	37.296	-121.8146
San Jose	IL	40.3051	-89.6048
San Jose	NM	36.0367	-106.1004
San José	PR	18.4039	-66.249
San Juan	PR	18.4046	-66.0637
San Juan	TX	26.1898	-98.1518
San Juan Bautista	CA	36.8451	-121.5369
San Juan Capistrano	CA	33.5009	-117.6544
San Leandro	CA	37.7034	-122.163
San Leanna	TX	30.144	-97.8194
San Leon	TX	29.4911	-94.9414
San Lorenzo	CA	37.6759	-122.136
San Lorenzo	NM	32.8054	-107.9202
San Lorenzo	PR	18.1871	-65.9674
San Lucas	CA	36.1283	-121.0217
San Luis	AZ	32.4857	-114.7219
San Luis	CO	37.2024	-105.4225
San Luis	NM	35.7009	-107.0431
San Luis Obispo	CA	35.2662	-120.6684
San Manuel	AZ	32.6091	-110.6415
San Mar	MD	39.5522	-77.6409
San Marcos	CA	33.1326	-117.1699
San Marcos	TX	29.8724	-97.936
San Marine	OR	44.3547	-124.094
San Marino	CA	34.1227	-118.1129
San Martin	CA	37.0829	-121.5963
San Mateo	CA	37.5603	-122.3106
San Mateo	NM	35.3381	-107.6461
San Miguel	AZ	31.6295	-111.7801
San Miguel	CA	35.7534	-120.6924
San Miguel	NM	32.1535	-106.7268
San Pablo	CA	37.9629	-122.3426
San Pablo	NM	32.2507	-106.7626
San Pasqual	CA	34.1392	-118.1025
San Patricio	TX	27.9843	-97.7702
San Pedro	NM	35.228	-106.1847
San Pedro	TX	25.9813	-97.5882
San Perlita	TX	26.501	-97.6396
San Pierre	IN	41.1993	-86.8907
San Rafael	CA	37.981	-122.5069
San Rafael	NM	35.0982	-107.9049
San Ramon	CA	37.7653	-121.932
San Saba	TX	31.1974	-98.7194
San Sebastián	PR	18.3355	-66.9948
San Simeon	CA	35.6182	-121.1374
San Simon	AZ	32.2682	-109.2302
San Tan Valley	AZ	33.1786	-111.5628
San Ygnacio	TX	27.0532	-99.4237
San Ysidro	NM	32.3568	-106.8129
Sanatoga	PA	40.2508	-75.5882
Sanborn	IA	43.1814	-95.6553
Sanborn	MN	44.21	-95.1295
Sanborn	ND	46.9428	-98.2238
Sanborn	NY	43.1451	-78.8777
Sanbornville	NH	43.5525	-71.0298
Sanctuary	TX	32.9132	-97.5877
Sand	CA	36.6218	-121.8477
Sand Coulee	MT	47.4024	-111.1726
Sand Fork	WV	38.9155	-80.7465
Sand Hill	OK	35.6343	-95.2012
Sand Hill	PA	40.3614	-76.4217
Sand Lake	MI	44.329	-83.6657
Sand Pillow	WI	44.3313	-90.7637
Sand Point	AK	55.3135	-160.4843
Sand Point	OK	33.9602	-96.5711
Sand Ridge	NY	43.2557	-76.23
Sand Rock	AL	34.2312	-85.7704
Sand Springs	OK	36.1365	-96.132
Sand Springs	TX	32.2804	-101.3472
Sandborn	IN	38.8968	-87.1846
Sanders	AZ	35.2092	-109.3191
Sanders	KY	38.6547	-84.9467
Sanderson	TX	30.1508	-102.4079
Sandersville	GA	32.9821	-82.8097
Sandersville	MS	31.784	-89.0398
Sandia	TX	28.0212	-97.8676
Sandia Heights	NM	35.1743	-106.4884
Sandia Knolls	NM	35.1604	-106.2988
Sandia Park	NM	35.1648	-106.3657
Sandoval	IL	38.6121	-89.1193
Sandoval	TX	26.4182	-99.0794
Sandpoint	ID	48.2817	-116.56
Sands Point	NY	40.8534	-73.7036
Sandston	VA	37.5131	-77.313
Sandstone	MN	46.129	-92.8646
Sandusky	IA	40.448	-91.389
Sandusky	IN	39.4209	-85.4801
Sandusky	MI	43.4202	-82.833
Sandusky	OH	41.4559	-82.7144
Sandwich	IL	41.6501	-88.619
Sandwich	MA	41.7571	-70.498
Sandy	OR	45.3981	-122.2688
Sandy	PA	41.1023	-78.7772
Sandy	UT	40.5717	-111.8499
Sandy Creek	NC	34.2819	-78.1587
Sandy Creek	NY	43.6434	-76.0863
Sandy Hollow-Escondidas	TX	27.9282	-97.8015
Sandy Hook	CT	41.409	-73.2426
Sandy Hook	KY	38.0934	-83.1226
Sandy Hook	MD	39.3285	-77.7051
Sandy Hook	WI	42.5466	-90.6168
Sandy Lake	PA	41.3502	-80.0837
Sandy Level	VA	36.5738	-79.7281
Sandy Oaks	TX	29.1817	-98.4092
Sandy Point	TX	29.4013	-95.4817
Sandy Ridge	PA	40.8112	-78.2308
Sandy Springs	GA	33.9315	-84.3689
Sandy Springs	SC	34.6025	-82.7509
Sandy Valley	NV	35.8421	-115.6305
Sandyfield	NC	34.3676	-78.3038
Sandyville	IA	41.3709	-93.3862
Sandyville	OH	40.6469	-81.367
Sanford	AL	31.2988	-86.3988
Sanford	CO	37.2574	-105.9008
Sanford	FL	28.7894	-81.2756
Sanford	ME	43.4241	-70.7579
Sanford	MI	43.6782	-84.3855
Sanford	NC	35.4967	-79.1719
Sanford	TX	35.7026	-101.5318
Sanford	VA	37.9332	-75.6687
Sangaree	SC	33.0327	-80.1253
Sanger	CA	36.699	-119.5575
Sanger	TX	33.3821	-97.1654
Sangrey	MT	48.2816	-109.8166
Sanibel	FL	26.451	-82.1057
Sankertown	PA	40.4714	-78.592
Sanostee	NM	36.4305	-108.863
Sans Souci	SC	34.8908	-82.423
Sansom Park	TX	32.8027	-97.4021
Santa Ana	CA	33.7363	-117.8829
Santa Ana Pueblo	NM	35.3523	-106.5154
Santa Anna	TX	31.7369	-99.3254
Santa Barbara	CA	34.4036	-119.7137
Santa Bárbara	PR	18.3955	-65.9176
Santa Clara	CA	37.3646	-121.968
Santa Clara	NM	32.78	-108.1493
Santa Clara	OR	44.115	-123.1343
Santa Clara	PR	18.2093	-66.1334
Santa Clara	TX	29.5931	-98.1606
Santa Clara	UT	37.1314	-113.6566
Santa Clara Pueblo	NM	35.9708	-106.1021
Santa Clarita	CA	34.4165	-118.5007
Santa Claus	GA	32.1707	-82.3296
Santa Claus	IN	38.1161	-86.9272
Santa Cruz	AZ	33.2327	-112.1594
Santa Cruz	CA	36.9744	-122.0353
Santa Cruz	NM	35.994	-106.0358
Santa Cruz	TX	26.3537	-98.7676
Santa Fe	NM	35.662	-105.9818
Santa Fe	TX	29.3876	-95.1015
Santa Fe Foothills	NM	35.628	-105.8981
Santa Fe Springs	CA	33.9336	-118.0626
Santa Isabel	PR	17.9691	-66.4051
Santa Margarita	CA	35.3894	-120.6082
Santa Maria	CA	34.9331	-120.4436
Santa Maria	TX	26.077	-97.8474
Santa María	PR	18.2709	-65.6617
Santa Monica	CA	34.0109	-118.4982
Santa Monica	TX	26.3694	-97.5889
Santa Nella	CA	37.1012	-121.0157
Santa Paula	CA	34.3549	-119.0663
Santa Rita	MT	48.6985	-112.3188
Santa Rita Ranch	TX	30.6637	-97.8306
Santa Rosa	AZ	32.3325	-112.0463
Santa Rosa	CA	38.4458	-122.7062
Santa Rosa	NM	34.9361	-104.675
Santa Rosa	TX	26.2561	-97.8253
Santa Rosa Valley	CA	34.2459	-118.9018
Santa Susana	CA	34.2586	-118.6643
Santa Teresa	NM	31.8714	-106.6734
Santa Venetia	CA	38.0055	-122.5028
Santa Ynez	CA	34.6175	-120.0964
Santaquin	UT	39.9699	-111.7944
Santee	CA	32.855	-116.9861
Santee	NE	42.8387	-97.8495
Santee	SC	33.4846	-80.49
Santel	TX	26.3756	-98.8833
Santiago	WA	47.2988	-124.232
Santo	TX	32.6056	-98.2138
Santo Domingo	PR	18.0742	-66.7449
Santo Domingo Pueblo	NM	35.5224	-106.3676
Sapphire Ridge	MT	46.8866	-110.2522
Sappington	MO	38.526	-90.3731
Sapulpa	OK	36.0042	-96.1233
Sarah Ann	WV	37.7085	-81.9881
Sarahsville	OH	39.8071	-81.4695
Saraland	AL	30.8546	-88.1098
Saranac	MI	42.9273	-85.2095
Saranac Lake	NY	44.3259	-74.1309
Saranap	CA	37.8878	-122.0761
Sarasota	FL	27.3383	-82.5437
Sarasota Springs	FL	27.3088	-82.4758
Saratoga	AR	33.7437	-93.9043
Saratoga	CA	37.2683	-122.0262
Saratoga	IN	40.2368	-84.9158
Saratoga	NC	35.6537	-77.7756
Saratoga	WY	41.4524	-106.8117
Saratoga Springs	NY	43.0677	-73.7781
Saratoga Springs	UT	40.3446	-111.9159
Sarben	NE	41.1663	-101.3044
Sarcoxie	MO	37.0685	-94.1254
Sardinia	IN	39.1531	-85.631
Sardinia	OH	39.0071	-83.8021
Sardis	AL	34.1724	-86.1191
Sardis	AR	34.533	-92.4067
Sardis	GA	32.9751	-81.7615
Sardis	KY	38.5336	-83.9517
Sardis	MS	34.4355	-89.9114
Sardis	OH	39.6269	-80.9058
Sardis	TN	35.4424	-88.2912
Sarepta	LA	32.895	-93.4515
Sargeant	MN	43.8061	-92.8002
Sargent	NE	41.6397	-99.3689
Sargent	TX	28.7975	-95.6418
Sarita	TX	27.2229	-97.7956
Sarles	ND	48.945	-98.9969
Saronville	NE	40.6028	-97.9388
Sartell	MN	45.6181	-94.2122
Sasakwa	OK	34.9468	-96.5253
Sasser	GA	31.7199	-84.3478
Satanta	KS	37.4378	-100.988
Satartia	MS	32.672	-90.5445
Satellite Beach	FL	28.1787	-80.5994
Saticoy	CA	34.2825	-119.1428
Satilla	GA	31.7919	-82.5592
Satsop	WA	47.0229	-123.483
Satsuma	AL	30.8579	-88.0634
Sattley	CA	39.6299	-120.4373
Saucier	MS	30.6209	-89.1423
Saugany Lake	IN	41.7217	-86.5919
Saugatuck	CT	41.1121	-73.3688
Saugatuck	MI	42.6614	-86.2046
Saugerties	NY	42.0742	-73.9419
Saugerties South	NY	42.0618	-73.9525
Sauget	IL	38.5859	-90.1531
Saugus	MA	42.4684	-71.0139
Sauk	IL	41.4901	-87.5706
Sauk	WI	43.2733	-89.7325
Sauk Centre	MN	45.7365	-94.9527
Sauk Rapids	MN	45.5947	-94.1527
Saukville	WI	43.3889	-87.9439
Saulsbury	TN	35.0488	-89.0883
Sault Ste. Marie	MI	46.4762	-84.3705
Saumsville	VA	38.932	-78.5009
Saunders Lake	OR	43.5197	-124.2117
Saunemin	IL	40.8922	-88.4053
Sausal	NM	34.6803	-106.7589
Sausalito	CA	37.8584	-122.4918
Sautee-Nacoochee	GA	34.6888	-83.6831
Savage	MD	39.1465	-76.8216
Savage	MN	44.7591	-93.3642
Savage	MT	47.4536	-104.3414
Savage	VA	37.5501	-75.7983
Savageville	VA	37.6825	-75.7592
Savanna	IL	42.0938	-90.1391
Savanna	OK	34.8371	-95.8336
Savannah	GA	32.018	-81.1965
Savannah	MO	39.9388	-94.828
Savannah	NY	43.0667	-76.7595
Savannah	OH	40.9694	-82.3696
Savannah	TN	35.2209	-88.2351
Savannah	TX	33.2257	-96.9081
Saverton	MO	39.6442	-91.2697
Savona	NY	42.2831	-77.2237
Savonburg	KS	37.7491	-95.1418
Savoonga	AK	63.6797	-170.4833
Savoy	IL	40.0591	-88.2545
Savoy	TX	33.5998	-96.366
Saw Creek	PA	41.1195	-75.0463
Sawgrass	FL	30.1913	-81.3711
Sawmill	AZ	35.8862	-109.158
Sawmills	NC	35.8176	-81.4763
Sawpit	CO	37.9947	-108.0021
Sawyer	KS	37.4985	-98.683
Sawyer	ND	48.0895	-101.0533
Sawyer	OK	34.0187	-95.3785
Sawyerville	IL	39.0819	-89.8045
Sawyerwood	OH	41.0344	-81.4408
Saxapahaw	NC	35.9608	-79.3162
Saxis	VA	37.9262	-75.7236
Saxman	AK	55.3232	-131.5891
Saxon	SC	34.9611	-81.9693
Saxon	WI	46.4941	-90.41
Saxonburg	PA	40.751	-79.815
Saxton	PA	40.2127	-78.2471
Saxtons River	VT	43.1394	-72.5111
Saybrook	IL	40.4281	-88.5262
Saybrook Manor	CT	41.2834	-72.4066
Saybrook-on-the-Lake	OH	41.867	-80.8791
Saylorsburg	PA	40.899	-75.3168
Saylorville	IA	41.6808	-93.627
Sayner	WI	45.9878	-89.5419
Sayre	OK	35.2957	-99.6282
Sayre	PA	41.9857	-76.5208
Sayreville	NJ	40.4669	-74.3202
Sayville	NY	40.7476	-73.0852
Scaggsville	MD	39.1407	-76.8826
Scales Mound	IL	42.4748	-90.2526
Scalp Level	PA	40.2495	-78.8443
Scammon	KS	37.2792	-94.8236
Scammon Bay	AK	61.8419	-165.5833
Scandia	KS	39.7969	-97.784
Scandia	MN	45.2515	-92.8334
Scandinavia	WI	44.4607	-89.1465
Scanlon	MN	46.7059	-92.4287
Scappoose	OR	45.7581	-122.8731
Scarbro	WV	37.9511	-81.1706
Scarsdale	NY	40.9936	-73.7772
Scarville	IA	43.471	-93.6184
Scenic	AZ	36.7936	-114.0128
Scenic Oaks	TX	29.7039	-98.6677
Schaefer Lake	IN	39.2817	-85.7498
Schaefferstown	PA	40.2968	-76.2939
Schaghticoke	NY	42.9014	-73.5896
Schall Circle	FL	26.7152	-80.1143
Schaller	IA	42.4965	-95.2963
Schaumburg	IL	42.0289	-88.0838
Schell	MO	38.0191	-94.1168
Schellsburg	PA	40.0482	-78.6434
Schenectady	NY	42.8026	-73.9272
Schenevus	NY	42.5497	-74.8269
Schenley	PA	40.6862	-79.6489
Schererville	IN	41.4852	-87.4434
Schertz	TX	29.5633	-98.2509
Schiller Park	IL	41.9586	-87.8693
Schlater	MS	33.6397	-90.3494
Schleswig	IA	42.161	-95.4346
Schlusser	PA	40.2446	-77.1863
Schnecksville	PA	40.6709	-75.6207
Schneider	IN	41.192	-87.4457
Schnellville	IN	38.3452	-86.7563
Schoenchen	KS	38.7129	-99.3323
Schoeneck	PA	40.2444	-76.1782
Schofield	WI	44.9133	-89.6215
Schofield Barracks	HI	21.4928	-158.0622
Schoharie	NY	42.6666	-74.3133
Schoolcraft	MI	42.1169	-85.6337
Schooner Bay	VA	37.7637	-75.7686
Schram	IL	39.1598	-89.4668
Schriever	LA	29.7287	-90.8354
Schroon Lake	NY	43.8351	-73.7669
Schubert	PA	40.5005	-76.2186
Schulenburg	TX	29.682	-96.9075
Schulter	OK	35.5113	-95.9565
Schurz	NV	38.9794	-118.8334
Schuyler	NE	41.4501	-97.0616
Schuyler	VA	37.7955	-78.6976
Schuyler Lake	NY	42.7786	-75.0335
Schuylerville	NY	43.101	-73.5812
Schuylkill Haven	PA	40.6283	-76.1725
Schwana	WA	46.8221	-119.9233
Schwenksville	PA	40.2579	-75.4657
Science Hill	KY	37.1732	-84.6337
Scio	NY	42.1732	-77.9795
Scio	OH	40.399	-81.0882
Scio	OR	44.7043	-122.8511
Sciota	IL	40.5626	-90.748
Sciotodale	OH	38.7513	-82.851
Scipio	IN	39.0743	-85.715
Scipio	OK	35.0513	-95.9556
Scipio	UT	39.2491	-112.1044
Scircleville	IN	40.2881	-86.3016
Scissors	TX	26.1333	-98.0475
Scituate	MA	42.1803	-70.7344
Scobey	MT	48.7904	-105.4206
Scofield	UT	39.7198	-111.1623
Scooba	MS	32.8302	-88.4771
Scotch Meadows	NC	34.6889	-79.5177
Scotchtown	NY	41.4762	-74.3654
Scotia	CA	40.4788	-124.1047
Scotia	NE	41.4678	-98.7024
Scotia	NY	42.832	-73.9604
Scotia	SC	32.6805	-81.2433
Scotland	GA	32.0472	-82.8176
Scotland	IN	38.9091	-86.9048
Scotland	PA	39.9698	-77.5844
Scotland	SD	43.1482	-97.7198
Scotland	TX	33.6473	-98.4688
Scotland	VA	37.1811	-76.7965
Scotland Neck	NC	36.1308	-77.4214
Scotsdale	MO	38.3946	-90.5898
Scott	AR	34.6977	-92.0939
Scott	IN	41.7428	-85.5577
Scott	KS	38.4789	-100.9031
Scott	LA	30.2398	-92.0948
Scott	MO	37.2245	-89.5376
Scott	MS	33.5945	-91.076
Scott	OH	40.9887	-84.584
Scott AFB	IL	38.543	-89.8521
Scottdale	GA	33.7954	-84.266
Scottdale	PA	40.1034	-79.5898
Scotts	MI	42.1941	-85.4137
Scotts Corners	NY	41.1889	-73.5561
Scotts Hill	TN	35.5183	-88.2523
Scotts Mills	OR	45.041	-122.6689
Scotts Valley	CA	37.0555	-122.0118
Scottsbluff	NE	41.8681	-103.662
Scottsboro	AL	34.6446	-86.0482
Scottsburg	IN	38.6845	-85.7822
Scottsburg	NY	42.6638	-77.7123
Scottsburg	VA	36.7592	-78.7912
Scottsdale	AZ	33.6843	-111.8614
Scottsmoor	FL	28.768	-80.871
Scottsville	KS	39.5426	-97.9523
Scottsville	KY	36.7493	-86.2076
Scottsville	NY	43.0223	-77.7534
Scottsville	TX	32.5404	-94.2393
Scottsville	VA	37.8113	-78.4882
Scottville	IL	39.4777	-90.1038
Scottville	MI	43.9511	-86.2798
Scranton	AR	35.3604	-93.5397
Scranton	IA	42.0192	-94.5492
Scranton	KS	38.778	-95.7411
Scranton	ND	46.1495	-103.143
Scranton	PA	41.4042	-75.6659
Scranton	SC	33.9173	-79.7441
Screven	GA	31.4842	-82.0169
Scribner	NE	41.6652	-96.6653
Scurry	TX	32.5123	-96.3849
Sea Breeze	NC	34.0675	-77.8923
Sea Bright	NJ	40.3594	-73.9749
Sea Cliff	NY	40.8462	-73.6504
Sea Girt	NJ	40.1305	-74.0338
Sea Isle	NJ	39.1508	-74.7027
Sea Ranch	CA	38.7253	-123.4583
Sea Ranch Lakes	FL	26.1999	-80.0984
SeaTac	WA	47.4434	-122.2983
Seabeck	WA	47.6443	-122.818
Seaboard	NC	36.4907	-77.442
Seabrook	MA	41.5854	-70.498
Seabrook	MD	38.9821	-76.8511
Seabrook	SC	32.5348	-80.7562
Seabrook	TX	29.5947	-94.9915
Seabrook Beach	NH	42.8809	-70.8245
Seabrook Farms	NJ	39.5012	-75.2204
Seabrook Island	SC	32.575	-80.182
Seacliff	CA	36.9773	-121.9186
Seadrift	TX	28.4132	-96.7167
Seaford	DE	38.6573	-75.6134
Seaford	NY	40.6662	-73.4926
Seaforth	MN	44.4759	-95.3359
Seagoville	TX	32.6534	-96.5451
Seagraves	TX	32.942	-102.5657
Seagrove	NC	35.5395	-79.7814
Seal Beach	CA	33.7544	-118.0713
Sealy	TX	29.7641	-96.1622
Seama	NM	35.0508	-107.5396
Seaman	OH	38.9309	-83.5677
Searchlight	NV	35.4554	-114.9204
Searcy	AR	35.2411	-91.7352
Searingtown	NY	40.7705	-73.6603
Searles	MN	44.2308	-94.4361
Searles Valley	CA	35.77	-117.3967
Searsboro	IA	41.5791	-92.7041
Searsport	ME	44.475	-68.9156
Seaside	CA	36.6251	-121.8178
Seaside	OR	45.989	-123.921
Seaside Heights	NJ	39.9449	-74.0783
Seaside Park	NJ	39.9264	-74.0787
Seat Pleasant	MD	38.8947	-76.8995
Seaton	IL	41.1023	-90.7991
Seatonville	IL	41.3671	-89.2748
Seattle	WA	47.6193	-122.3515
Seaview	HI	19.4067	-154.9214
Seaville	NJ	39.2072	-74.716
Seba Dalkai	AZ	35.4789	-110.4511
Sebastian	FL	27.7872	-80.48
Sebastian	TX	26.3452	-97.7963
Sebastopol	CA	38.4	-122.8276
Sebastopol	MS	32.5679	-89.334
Sebeka	MN	46.6292	-95.0879
Sebewaing	MI	43.7317	-83.4509
Seboyeta	NM	35.1989	-107.3827
Sebree	KY	37.6012	-87.5115
Sebring	FL	27.4714	-81.4516
Sebring	OH	40.92	-81.0253
Secaucus	NJ	40.782	-74.0676
Seco Mines	TX	28.7505	-100.5015
Second Mesa	AZ	35.8514	-110.498
Seconsett Island	MA	41.5668	-70.5122
Secor	IL	40.7418	-89.135
Secretary	MD	38.6082	-75.947
Section	AL	34.5816	-85.9849
Security-Widefield	CO	38.7511	-104.716
Sedalia	CO	39.4397	-104.9699
Sedalia	KY	36.6486	-88.6014
Sedalia	MO	38.706	-93.2345
Sedalia	NC	36.0758	-79.6177
Sedan	KS	37.1285	-96.1848
Sedan	MN	45.5782	-95.2453
Sedan	MT	45.9633	-110.8793
Sedgewickville	MO	37.5146	-89.906
Sedgwick	AR	35.9742	-90.8621
Sedgwick	CO	40.9355	-102.5256
Sedgwick	KS	37.9181	-97.4202
Sedillo	NM	35.087	-106.2878
Sedley	VA	36.7769	-76.9899
Sedona	AZ	34.8585	-111.7931
Sedro-Woolley	WA	48.5114	-122.2321
Seeley	CA	32.7905	-115.685
Seeley	NJ	39.4833	-75.2412
Seeley Lake	MT	47.1705	-113.4586
Seelyville	IN	39.4934	-87.2669
Seffner	FL	28.0016	-82.2741
Seguin	TX	29.5902	-97.9686
Segundo	CO	37.1225	-104.7397
Sehili	AZ	36.2808	-109.1855
Seibert	CO	39.298	-102.8695
Seiling	OK	36.1447	-98.9254
Seis Lagos	TX	33.0715	-96.5668
Sekiu	WA	48.263	-124.3035
Selah	WA	46.6459	-120.5383
Selawik	AK	66.5921	-160.0022
Selby	SD	45.5057	-100.0329
Selbyville	DE	38.4622	-75.2148
Selden	KS	39.5414	-100.5672
Selden	NY	40.8714	-73.0466
Seldovia	AK	59.4613	-151.5888
Selfridge	ND	46.0417	-100.9244
Seligman	AZ	35.3256	-112.8572
Seligman	MO	36.5234	-93.939
Selinsgrove	PA	40.8001	-76.8654
Sellers	SC	34.2826	-79.4723
Sellersburg	IN	38.3995	-85.7743
Sellersville	PA	40.3605	-75.3069
Sells	AZ	31.9209	-111.8709
Selma	AL	32.417	-87.0357
Selma	CA	36.5717	-119.6139
Selma	IN	40.1866	-85.2738
Selma	NC	35.5397	-78.2917
Selma	OR	42.2797	-123.6151
Selma	TX	29.5865	-98.3153
Selma	VA	37.8041	-79.8499
Selman	OK	36.8014	-99.4893
Selmer	TN	35.1706	-88.5951
Selmont-West Selmont	AL	32.3783	-87.0069
Seltzer	PA	40.6959	-76.2365
Selz	ND	47.8594	-99.8934
Seminary	MS	31.5577	-89.4993
Seminole	FL	27.8427	-82.7853
Seminole	OK	35.2348	-96.6493
Seminole	TX	32.7222	-102.6498
Seminole Manor	FL	26.5836	-80.1013
Semmes	AL	30.7962	-88.2476
Sena	NM	35.3036	-105.3913
Senath	MO	36.134	-90.1614
Senatobia	MS	34.6086	-89.981
Seneca	IL	41.3026	-88.6147
Seneca	KS	39.838	-96.0696
Seneca	MO	36.8445	-94.6092
Seneca	NE	42.0439	-100.8321
Seneca	OR	44.1352	-118.9763
Seneca	PA	41.3772	-79.7052
Seneca	SC	34.6811	-82.9656
Seneca	SD	45.0608	-99.5092
Seneca	WI	43.2658	-90.9566
Seneca Falls	NY	42.9116	-76.7971
Seneca Gardens	KY	38.228	-85.6764
Seneca Knolls	NY	43.1201	-76.2873
Senecaville	OH	39.9348	-81.4595
Senoia	GA	33.3077	-84.5548
Sentinel	OK	35.157	-99.1735
Sentinel Butte	ND	46.9194	-103.8406
Sequatchie	TN	35.1115	-85.5966
Sequim	WA	48.0737	-123.0878
Sequoia Crest	CA	36.1859	-118.6256
Sequoyah	OK	36.3797	-95.5968
Serena	IL	41.4872	-88.7319
Serenada	TX	30.7127	-97.6931
Sereno del Mar	CA	38.3837	-123.0731
Sergeant Bluff	IA	42.3975	-96.3509
Servia	IN	40.9552	-85.7371
Sesser	IL	38.0903	-89.0508
Setauket	NY	40.9489	-73.1151
Seth Ward	TX	34.2163	-101.6945
Seton	NM	35.5998	-105.9335
Seven Corners	VA	38.8655	-77.1448
Seven Devils	NC	36.1495	-81.8132
Seven Fields	PA	40.6867	-80.0639
Seven Hills	CO	40.0337	-105.3307
Seven Hills	OH	41.3793	-81.6763
Seven Lakes	NC	35.2642	-79.586
Seven Mile	AZ	33.7882	-109.9586
Seven Mile	OH	39.4859	-84.5523
Seven Mile Ford	VA	36.8156	-81.6322
Seven Oaks	SC	34.0462	-81.1409
Seven Oaks	TX	30.8518	-94.8579
Seven Points	TX	32.3387	-96.2344
Seven Springs	NC	35.2248	-77.8451
Seven Springs	PA	40.0267	-79.2941
Seven Valleys	PA	39.8545	-76.7667
Seventh Mountain	OR	44.0043	-121.3837
Severance	CO	40.5051	-104.8421
Severance	KS	39.7668	-95.2492
Severn	MD	39.1355	-76.6956
Severn	NC	36.5142	-77.1893
Severna Park	MD	39.0866	-76.5649
Severy	KS	37.622	-96.2275
Sevierville	TN	35.8897	-83.5799
Seville	CA	36.4835	-119.2259
Seville	FL	29.3402	-81.5095
Seville	GA	31.961	-83.6006
Seville	OH	41.0207	-81.8671
Seville Colony	MT	48.7058	-112.5929
Sewall's Point	FL	27.197	-80.1989
Sewanee	TN	35.1979	-85.9215
Seward	AK	60.1248	-149.3916
Seward	KS	38.1778	-98.7943
Seward	NE	40.9092	-97.0961
Seward	OK	35.7967	-97.487
Seward	PA	40.4131	-79.0219
Sewaren	NJ	40.5488	-74.2552
Sewell	NJ	39.7692	-75.1447
Sewickley	PA	40.5397	-80.1789
Sewickley Heights	PA	40.5595	-80.1528
Sewickley Hills	PA	40.5681	-80.1271
Sexton	IA	43.0749	-94.0892
Sextonville	WI	43.2795	-90.2924
Seymour	IA	40.6821	-93.1211
Seymour	IL	40.1068	-88.4271
Seymour	IN	38.9475	-85.8913
Seymour	MO	37.1474	-92.7688
Seymour	TN	35.8827	-83.7616
Seymour	TX	33.5952	-99.2585
Seymour	WI	44.5144	-88.3273
Shabbona	IL	41.7643	-88.8822
Shackle Island	TN	36.3775	-86.6168
Shade Gap	PA	40.1803	-77.8662
Shadeland	IN	40.3448	-86.9637
Shadow Lake	WA	47.4061	-122.0799
Shady Cove	OR	42.6053	-122.8194
Shady Dale	GA	33.3985	-83.5894
Shady Grove	OK	35.4685	-95.4115
Shady Hills	FL	28.403	-82.5451
Shady Hollow	TX	30.1645	-97.8631
Shady Point	OK	35.1276	-94.6686
Shady Shores	TX	33.1621	-97.035
Shady Side	MD	38.829	-76.5196
Shady Spring	WV	37.7016	-81.092
Shadybrook	TX	32.1169	-95.4277
Shadyside	OH	39.9719	-80.751
Shafer	MN	45.39	-92.7583
Shaft	MD	39.6223	-78.9429
Shafter	CA	35.4794	-119.2013
Shaftsburg	MI	42.8081	-84.2996
Shageluk	AK	62.6616	-159.5514
Shaker Heights	OH	41.4761	-81.5492
Shakertowne	MO	37.694	-89.8674
Shakopee	MN	44.7719	-93.4757
Shaktoolik	AK	64.3545	-161.1935
Shalimar	FL	30.4433	-86.583
Shallotte	NC	33.9782	-78.3808
Shallow Water	KS	38.3738	-100.9104
Shallowater	TX	33.6901	-101.9893
Shambaugh	IA	40.6575	-95.0353
Shamokin	PA	40.7881	-76.555
Shamokin Dam	PA	40.8582	-76.8258
Shamrock	OK	35.9107	-96.5777
Shamrock	TX	35.2154	-100.2461
Shamrock Colony	SD	44.621	-97.9651
Shamrock Lakes	IN	40.4114	-85.4274
Shandon	CA	35.6536	-120.3831
Shaniko	OR	45.0037	-120.7522
Shanksville	PA	40.0174	-78.9069
Shannon	GA	34.3403	-85.0841
Shannon	IA	40.8988	-94.2637
Shannon	IL	42.1524	-89.7402
Shannon	MS	34.1144	-88.6931
Shannon	NC	34.8477	-79.1396
Shannon Colony	SD	43.9826	-97.4251
Shannon Hills	AR	34.6176	-92.4022
Shannondale	WV	39.2126	-77.8107
Shanor-Northvue	PA	40.9138	-79.919
Shark River Hills	NJ	40.1923	-74.0474
Sharon	CT	41.879	-73.4616
Sharon	GA	33.5627	-82.7954
Sharon	KS	37.2497	-98.4177
Sharon	MA	42.1175	-71.186
Sharon	MS	31.7955	-89.0929
Sharon	ND	47.5972	-97.8987
Sharon	OK	36.2755	-99.3381
Sharon	PA	41.234	-80.4998
Sharon	SC	34.952	-81.3435
Sharon	TN	36.2351	-88.8251
Sharon	WI	42.4987	-88.7305
Sharon Center	OH	41.096	-81.7393
Sharon Hill	PA	39.9074	-75.2678
Sharon Springs	KS	38.8943	-101.7512
Sharon Springs	NY	42.793	-74.6128
Sharonville	OH	39.2806	-84.4075
Sharpes	FL	28.4436	-80.7614
Sharpsburg	GA	33.3371	-84.6509
Sharpsburg	IA	40.8045	-94.6381
Sharpsburg	KY	38.2017	-83.9251
Sharpsburg	MD	39.4576	-77.7493
Sharpsburg	NC	35.8664	-77.8303
Sharpsburg	PA	40.4932	-79.9215
Sharpsville	IN	40.3797	-86.0869
Sharpsville	PA	41.259	-80.4818
Sharptown	MD	38.5382	-75.7189
Shartlesville	PA	40.5162	-76.1001
Shasta	CA	40.592	-122.4779
Shasta Lake	CA	40.6766	-122.3809
Shattuck	OK	36.265	-99.8774
Shavano Park	TX	29.5844	-98.5562
Shaver Lake	CA	37.0992	-119.3257
Shavertown	PA	41.3188	-75.9404
Shaw	MS	33.6015	-90.772
Shaw Heights	CO	39.8575	-105.0391
Shawano	WI	44.7779	-88.586
Shawmut	MT	46.3447	-109.5122
Shawnee	KS	39.0175	-94.8058
Shawnee	OH	39.1397	-84.7778
Shawnee	OK	35.3694	-96.9564
Shawnee Hills	OH	39.6497	-83.7883
Shawneeland	VA	39.1959	-78.3458
Shawneetown	IL	37.7159	-88.1867
Shawneetown	MO	37.5511	-89.6555
Shawsville	VA	37.1704	-80.2544
Sheakleyville	PA	41.4438	-80.2067
Sheatown	PA	41.1938	-76.0189
Sheboygan	WI	43.7387	-87.7315
Sheboygan Falls	WI	43.7293	-87.8262
Shedd	OR	44.458	-123.1119
Sheep Ranch	CA	38.2074	-120.4602
Sheep Springs	NM	36.1592	-108.6905
Sheffield	AL	34.757	-87.6971
Sheffield	IA	42.8888	-93.2071
Sheffield	IL	41.358	-89.7392
Sheffield	OH	41.4569	-82.094
Sheffield	PA	41.701	-79.0299
Sheffield	TX	30.6859	-101.8224
Sheffield	VT	44.5961	-72.1152
Sheffield Lake	OH	41.4883	-82.0979
Shelbina	MO	39.693	-92.0397
Shelburn	IN	39.1791	-87.3971
Shelburne	VT	44.3905	-73.218
Shelburne Falls	MA	42.6095	-72.747
Shelby	AL	33.1069	-86.5854
Shelby	IA	41.5056	-95.4494
Shelby	IN	41.1934	-87.3427
Shelby	MI	43.6121	-86.3645
Shelby	MS	33.9505	-90.7651
Shelby	MT	48.5021	-111.862
Shelby	NC	35.2904	-81.5456
Shelby	NE	41.1942	-97.4263
Shelby	OH	40.8851	-82.6583
Shelbyville	IL	39.4095	-88.8
Shelbyville	IN	39.5453	-85.7795
Shelbyville	KY	38.2068	-85.2306
Shelbyville	MO	39.8073	-92.0399
Shelbyville	TN	35.5013	-86.4517
Shelbyville	TX	31.7593	-94.0772
Sheldahl	IA	41.8645	-93.6967
Sheldon	IA	43.1797	-95.8434
Sheldon	IL	40.771	-87.5658
Sheldon	MO	37.6584	-94.2957
Sheldon	ND	46.5885	-97.4944
Sheldon	SC	32.5955	-80.7994
Sheldon	TX	29.8598	-95.1332
Sheldon	WI	45.3119	-90.9567
Shell	WY	44.5345	-107.7845
Shell Knob	MO	36.5958	-93.5966
Shell Lake	WI	45.7264	-91.91
Shell Point	SC	32.3756	-80.7538
Shell Ridge	CA	37.9059	-122.0344
Shell Rock	IA	42.7123	-92.5817
Shell Valley	ND	48.8086	-99.8271
Shelley	ID	43.3795	-112.1261
Shellman	GA	31.7571	-84.6159
Shellsburg	IA	42.0929	-91.8713
Shelltown	PA	40.4568	-78.2067
Shelly	MN	47.4582	-96.8197
Shellytown	PA	40.4092	-78.2106
Shelocta	PA	40.6563	-79.3003
Shelter Cove	CA	40.039	-124.0558
Shelter Island	NY	41.0553	-72.2971
Shelter Island Heights	NY	41.0555	-72.3604
Shelton	CT	41.3046	-73.1392
Shelton	NE	40.7783	-98.7295
Shelton	WA	47.2189	-123.1112
Shenandoah	IA	40.7582	-95.3721
Shenandoah	LA	30.4026	-91.0037
Shenandoah	PA	40.8171	-76.2007
Shenandoah	TX	30.184	-95.4557
Shenandoah	VA	38.4871	-78.6165
Shenandoah Farms	VA	38.9753	-78.0476
Shenandoah Heights	PA	40.8334	-76.2062
Shenandoah Junction	WV	39.3489	-77.8368
Shenandoah Retreat	VA	39.1393	-77.8626
Shenandoah Shores	VA	38.9622	-78.1402
Shenorock	NY	41.331	-73.7406
Shepardsville	IN	39.6047	-87.4229
Shepherd	MI	43.5236	-84.6927
Shepherd	MT	45.9468	-108.3463
Shepherd	TX	30.4862	-95.0113
Shepherdstown	WV	39.4319	-77.8047
Shepherdsville	KY	37.9814	-85.702
Sheppards Mill	NJ	39.4124	-75.3137
Sheppton	PA	40.8964	-76.1196
Sherando	VA	37.9901	-78.9425
Sherburn	MN	43.6549	-94.7275
Sherburne	NY	42.6806	-75.4965
Sheridan	AR	34.3216	-92.4431
Sheridan	CA	38.9731	-121.3509
Sheridan	CO	39.6478	-105.0175
Sheridan	IL	41.5295	-88.6807
Sheridan	IN	40.1309	-86.2185
Sheridan	MI	43.2098	-85.0798
Sheridan	MO	40.5172	-94.6146
Sheridan	MT	45.4588	-112.1946
Sheridan	OR	45.0959	-123.3981
Sheridan	TX	29.5113	-96.673
Sheridan	WY	44.7962	-106.9642
Sheridan Lake	CO	38.4667	-102.2944
Sherman	CT	41.5721	-73.4951
Sherman	IL	39.8903	-89.6045
Sherman	MS	34.3612	-88.8387
Sherman	NY	42.1592	-79.5943
Sherman	SD	43.7575	-96.4757
Sherman	TX	33.6286	-96.6267
Sherrard	IL	41.3142	-90.4972
Sherrelwood	CO	39.8383	-105.0023
Sherrill	AR	34.3851	-91.9518
Sherrill	IA	42.6046	-90.7842
Sherrill	NY	43.0704	-75.5992
Sherrodsville	OH	40.4945	-81.2441
Sherwood	AR	34.852	-92.2045
Sherwood	MI	41.9997	-85.2394
Sherwood	ND	48.9619	-101.6328
Sherwood	OH	41.292	-84.5481
Sherwood	OR	45.3595	-122.8424
Sherwood	TN	35.0749	-85.9259
Sherwood	WI	44.1769	-88.275
Sherwood Manor	CT	42.0112	-72.5674
Sherwood Shores	TX	33.8477	-96.8149
Shevlin	MN	47.5301	-95.2595
Sheyenne	ND	47.8273	-99.1168
Shickley	NE	40.4165	-97.7241
Shickshinny	PA	41.1542	-76.1509
Shidler	OK	36.7805	-96.66
Shields	MI	43.4229	-84.0741
Shillington	PA	40.3026	-75.9671
Shiloh	AL	34.4627	-85.8776
Shiloh	GA	32.8116	-84.6987
Shiloh	IL	38.552	-89.9151
Shiloh	NJ	39.4624	-75.2924
Shiloh	OH	39.815	-84.2323
Shiloh	PA	39.9732	-76.792
Shiloh	SC	33.9482	-80.0189
Shiloh	TN	35.1098	-88.3645
Shindler	SD	43.4677	-96.6355
Shiner	TX	29.4337	-97.1736
Shingle Springs	CA	38.6659	-120.9362
Shinglehouse	PA	41.967	-78.1905
Shingletown	CA	40.5061	-121.8557
Shinnecock Hills	NY	40.8886	-72.4528
Shinnston	WV	39.3923	-80.299
Shiocton	WI	44.445	-88.5764
Ship Bottom	NJ	39.6454	-74.183
Shipman	IL	39.1195	-90.0452
Shipman	VA	37.7308	-78.8409
Shippensburg	PA	40.0487	-77.5232
Shippensburg University	PA	40.0617	-77.5228
Shippenville	PA	41.251	-79.4626
Shippingport	PA	40.6251	-80.4159
Shiprock	NM	36.7907	-108.6961
Shipshewana	IN	41.6743	-85.5765
Shipshewana Lake	IN	41.6836	-85.6097
Shiremanstown	PA	40.2224	-76.9556
Shirley	AR	35.6438	-92.3135
Shirley	IL	40.4075	-89.0643
Shirley	IN	39.8909	-85.5799
Shirley	MA	42.5365	-71.6674
Shirley	NY	40.7936	-72.8759
Shirleysburg	PA	40.2974	-77.8764
Shiro	TX	30.604	-95.8876
Shishmaref	AK	66.233	-166.1253
Shively	KY	38.1988	-85.8139
Shoal Creek	AL	33.4308	-86.6109
Shoal Creek Drive	MO	37.037	-94.5228
Shoal Creek Estates	MO	37.0173	-94.4934
Shoals	IN	38.6655	-86.7937
Shoemakersville	PA	40.4999	-75.9698
Shokan	NY	41.9809	-74.213
Sholes	NE	42.3348	-97.2946
Shongaloo	LA	32.9403	-93.2932
Shongopovi	AZ	35.8097	-110.5334
Shonto	AZ	36.587	-110.6625
Shopiere	WI	42.5722	-88.9362
Shoreacres	TX	29.621	-95.019
Shoreham	MI	42.0604	-86.5114
Shoreham	NY	40.9571	-72.9071
Shorehaven	NY	41.5607	-73.6641
Shoreline	WA	47.7569	-122.3455
Shoreview	MN	45.083	-93.1405
Shorewood	IL	41.5175	-88.2152
Shorewood	MN	44.9024	-93.5953
Shorewood	WI	43.0913	-87.8867
Shorewood Forest	IN	41.46	-87.1482
Shorewood Hills	WI	43.0789	-89.4469
Shorewood-Tower Hills-Harbert	MI	41.8815	-86.6177
Short	OK	35.5682	-94.4954
Short Hills	NJ	40.7392	-74.3274
Short Pump	VA	37.6566	-77.62
Shorter	AL	32.4115	-85.9728
Shortsville	NY	42.9556	-77.2226
Shoshone	CA	35.9672	-116.3088
Shoshone	ID	42.9362	-114.4047
Shoshoni	WY	43.2381	-108.1068
Show Low	AZ	34.2651	-110.0383
Shreve	OH	40.6813	-82.0218
Shreveport	LA	32.4669	-93.7922
Shrewsbury	MO	38.5866	-90.3282
Shrewsbury	NJ	40.3265	-74.0574
Shrewsbury	PA	39.7713	-76.6799
Shrewsbury	WV	38.2075	-81.4674
Shrub Oak	NY	41.3273	-73.8299
Shubert	NE	40.2359	-95.6836
Shubuta	MS	31.862	-88.7021
Shueyville	IA	41.8463	-91.6512
Shullsburg	WI	42.5733	-90.2348
Shumway	AZ	34.4145	-110.0649
Shumway	IL	39.1834	-88.6532
Shungnak	AK	66.8805	-157.15
Shuqualak	MS	32.9793	-88.5693
Siasconset	MA	41.2653	-69.973
Sibley	IA	43.4015	-95.743
Sibley	IL	40.5876	-88.3782
Sibley	LA	32.5425	-93.2939
Sibley	MO	39.1759	-94.2009
Sibley	ND	47.2186	-97.9653
Sicangu	SD	43.0138	-100.5757
Sicily Island	LA	31.8488	-91.6594
Sicklerville	NJ	39.7425	-74.9902
Sickles Corner	PA	40.5533	-78.2798
Sidell	IL	39.9097	-87.8236
Sidman	PA	40.3236	-78.7523
Sidney	AR	36.0044	-91.6583
Sidney	IA	40.7459	-95.6447
Sidney	IL	40.0254	-88.0722
Sidney	IN	41.105	-85.7429
Sidney	MT	47.7155	-104.1672
Sidney	NE	41.1336	-102.9695
Sidney	NY	42.3083	-75.3978
Sidney	OH	40.2895	-84.1667
Sidon	MS	33.4079	-90.2081
Siena College	NY	42.719	-73.75
Sienna	TX	29.4854	-95.5063
Sierra	CA	38.0756	-120.1593
Sierra Blanca	TX	31.1834	-105.3395
Sierra Brooks	CA	39.6426	-120.2154
Sierra Madre	CA	34.1688	-118.0502
Sierra Ridge	CO	39.5286	-104.8172
Sierra View	PA	40.9898	-75.4202
Sierra Vista	AZ	31.5654	-110.3145
Sierra Vista Southeast	AZ	31.4525	-110.219
Sierraville	CA	39.5822	-120.3621
Siesta Acres	TX	28.7563	-100.4918
Siesta Key	FL	27.2748	-82.5493
Siesta Shores	TX	26.8503	-99.2558
Sigel	IL	39.2255	-88.4947
Siglerville	PA	40.7368	-77.5319
Signal Hill	CA	33.8035	-118.1697
Signal Mountain	TN	35.1439	-85.3415
Sigourney	IA	41.334	-92.2044
Sigurd	UT	38.8662	-111.9631
Sikes	LA	32.079	-92.4863
Sikeston	MO	36.885	-89.5874
Silas	AL	31.7678	-88.3259
Siler	NC	35.7261	-79.4557
Silerton	TN	35.3424	-88.8099
Silesia	MT	45.549	-108.8376
Siletz	OR	44.7218	-123.9187
Silex	MO	39.127	-91.0579
Silkworth	PA	41.2748	-76.073
Silo	OK	34.0357	-96.4745
Siloam	GA	33.5409	-83.0849
Siloam Springs	AR	36.1846	-94.5315
Silsbee	TX	30.3455	-94.1768
Silt	CO	39.548	-107.6527
Silvana	WA	48.2018	-122.2458
Silver	CA	36.4663	-118.6495
Silver	IA	41.1115	-95.6379
Silver	MS	33.0937	-90.499
Silver	NC	34.9972	-79.2292
Silver	NM	32.7786	-108.2694
Silver	NV	39.2639	-119.6357
Silver Bay	MN	47.2933	-91.2768
Silver Cliff	CO	38.1292	-105.3992
Silver Creek	MN	45.3082	-93.9864
Silver Creek	MS	31.6048	-90.0023
Silver Creek	NE	41.3153	-97.6651
Silver Creek	NY	42.5412	-79.169
Silver Firs	WA	47.8635	-122.1497
Silver Gate	MT	45.0198	-109.9829
Silver Grove	KY	39.0401	-84.4003
Silver Hill	MD	38.8398	-76.9386
Silver Lake	FL	28.8321	-81.8011
Silver Lake	IN	41.0743	-85.8929
Silver Lake	KS	39.0998	-95.8567
Silver Lake	MN	44.9042	-94.1986
Silver Lake	NC	34.1423	-77.9089
Silver Lake	NJ	39.4685	-75.2398
Silver Lake	OH	41.1563	-81.4557
Silver Lake	OR	43.1264	-121.0495
Silver Lake Colony	SD	44.8656	-97.6087
Silver Lakes	CA	34.7478	-117.345
Silver Peak	NV	37.7577	-117.6386
Silver Plume	CO	39.6954	-105.727
Silver Ridge	NJ	39.9617	-74.2359
Silver Spring	MD	39.0024	-77.0208
Silver Springs	AK	62.0193	-145.3583
Silver Springs	FL	29.2192	-82.0555
Silver Springs	NV	39.3835	-119.2146
Silver Springs	NY	42.6601	-78.0845
Silver Springs Shores	FL	29.1119	-82.0146
Silver Springs Shores East	FL	29.0494	-81.883
Silver Star	MT	45.6874	-112.2851
Silver Summit	UT	40.7489	-111.5139
Silverado	CA	33.7482	-117.6285
Silverado Resort	CA	38.3563	-122.2563
Silverdale	KS	37.0424	-96.9017
Silverdale	PA	40.3467	-75.2711
Silverdale	WA	47.6677	-122.6819
Silverhill	AL	30.5454	-87.7506
Silverstreet	SC	34.2177	-81.7146
Silverthorne	CO	39.6599	-106.0891
Silverton	CO	37.8109	-107.6647
Silverton	ID	47.4957	-115.9605
Silverton	OH	39.1884	-84.4009
Silverton	OR	45.0034	-122.7809
Silverton	TX	34.4714	-101.304
Silvis	IL	41.4977	-90.4101
Simi Valley	CA	34.2669	-118.7485
Simla	CO	39.1407	-104.0824
Simmesport	LA	30.981	-91.8143
Simms	MT	47.4925	-111.9536
Simms	OK	35.3987	-95.1647
Simonton	TX	29.6766	-95.9734
Simonton Lake	IN	41.7542	-85.9705
Simpson	IL	37.4674	-88.7579
Simpson	KS	39.386	-97.934
Simpson	LA	31.2646	-93.0161
Simpson	NC	35.5753	-77.279
Simpson	PA	41.595	-75.4796
Simpsonville	KY	38.2169	-85.3496
Simpsonville	SC	34.729	-82.2575
Sims	IL	38.3618	-88.5355
Sims	IN	40.5002	-85.8572
Sims	NC	35.7593	-78.0603
Sims Chapel	AL	31.2493	-88.143
Simsboro	LA	32.5323	-92.7839
Simsbury Center	CT	41.8806	-72.8067
Sinai	SD	44.2445	-97.044
Sinclair	WY	41.7761	-107.1199
Sinclairville	NY	42.2653	-79.259
Singac	NJ	40.8849	-74.2429
Singer	LA	30.6512	-93.4117
Singers Glen	VA	38.5465	-78.9144
Sinking Spring	OH	39.0747	-83.3871
Sinking Spring	PA	40.3247	-76.0225
Sinnamahoning	PA	41.3223	-78.0957
Sinton	TX	28.0384	-97.511
Sioux	IA	42.4953	-96.3899
Sioux Center	IA	43.0748	-96.1704
Sioux Falls	SD	43.5407	-96.732
Sioux Rapids	IA	42.8917	-95.1485
Sipsey	AL	33.8221	-87.0829
Siracusaville	LA	29.688	-91.1511
Siren	WI	45.7778	-92.3832
Sisco Heights	WA	48.1177	-122.1105
Sisquoc	CA	34.8618	-120.2944
Sisseton	SD	45.6625	-97.0453
Sissonville	WV	38.502	-81.6359
Sister Bay	WI	45.1871	-87.1294
Sisters	OR	44.2924	-121.553
Sistersville	WV	39.5598	-80.9987
Sitka	AK	57.1932	-135.3674
Six Mile	SC	34.8093	-82.8116
Six Mile Run	NJ	40.4702	-74.534
Six Shooter Canyon	AZ	33.3668	-110.7746
Sixteen Mile Stand	OH	39.2753	-84.3269
Skagway	AK	59.4644	-135.2757
Skamokawa Valley	WA	46.3152	-123.4014
Skaneateles	NY	42.9473	-76.4285
Skanee	MI	46.8732	-88.198
Skedee	OK	36.3805	-96.7039
Skellytown	TX	35.571	-101.173
Skelp	PA	40.6184	-78.2618
Skene	MS	33.704	-90.7974
Ski Gap	PA	40.316	-78.5172
Skiatook	OK	36.3465	-95.9454
Skidaway Island	GA	31.9378	-81.0464
Skidmore	MO	40.2879	-95.0795
Skidmore	TX	28.2684	-97.6853
Skidway Lake	MI	44.1944	-84.0462
Skillman	NJ	40.4282	-74.7123
Skippack	PA	40.2212	-75.4011
Skippers Corner	NC	34.3267	-77.9146
Skokie	IL	42.036	-87.74
Skokomish	WA	47.3283	-123.1588
Skowhegan	ME	44.7781	-69.7122
Skwentna	AK	61.8887	-151.2
Sky Lake	FL	28.4613	-81.3905
Sky Valley	CA	33.8912	-116.355
Sky Valley	GA	34.985	-83.334
Skykomish	WA	47.7099	-121.3564
Skyland	NV	39.0273	-119.9192
Skyland Estates	VA	38.9318	-78.0862
Skyline	AL	34.7985	-86.1224
Skyline	MN	44.1409	-94.0336
Skyline Acres	OH	39.2274	-84.5664
Skyline View	PA	40.3376	-76.7256
Skyline-Ganipa	NM	35.0361	-107.6162
Slabtown	PA	40.9031	-76.4019
Slana	AK	62.6036	-143.4553
Slate Springs	MS	33.7417	-89.3752
Slatedale	PA	40.7439	-75.6585
Slater	IA	41.8807	-93.6912
Slater	MO	39.2233	-93.0653
Slater	WY	41.8776	-104.7887
Slater-Marietta	SC	35.0375	-82.4909
Slaterville Springs	NY	42.3973	-76.3444
Slatington	PA	40.7536	-75.6108
Slaton	TX	33.4455	-101.6509
Slaughter	LA	30.7276	-91.1361
Slaughter Beach	DE	38.9183	-75.3133
Slaughters	KY	37.4896	-87.5053
Slaughterville	OK	35.0946	-97.2828
Slayden	TN	36.2913	-87.4656
Slayton	MN	43.9902	-95.7584
Sledge	MS	34.4326	-90.2212
Sleeping Buffalo	MT	48.4822	-107.5349
Sleepy Eye	MN	44.2989	-94.7236
Sleepy Hollow	CA	38.012	-122.5877
Sleepy Hollow	IL	42.0903	-88.3137
Sleepy Hollow	NY	41.0975	-73.8696
Sleepy Hollow	WY	44.2327	-105.4309
Sleepy Hollow Lake	NY	42.3036	-73.8106
Sleetmute	AK	61.6539	-157.103
Slick	OK	35.7788	-96.2648
Slickville	PA	40.4621	-79.5184
Slidell	LA	30.2889	-89.7829
Sligo	PA	41.1102	-79.5031
Slinger	WI	43.3354	-88.2765
Slippery Rock	PA	41.0695	-80.0579
Slippery Rock University	PA	41.0647	-80.0419
Sloan	IA	42.2331	-96.2248
Sloan	NY	42.8922	-78.7915
Sloatsburg	NY	41.162	-74.1909
Slocomb	AL	31.1121	-85.5987
Slovan	PA	40.3595	-80.385
Smackover	AR	33.3636	-92.7314
Smallwood	NY	41.6603	-74.8142
Smarr	GA	32.987	-83.883
Smartsville	CA	39.2053	-121.2929
Smeltertown	CO	38.5523	-106.0084
Smelterville	ID	47.5424	-116.1774
Smethport	PA	41.8084	-78.4447
Smicksburg	PA	40.8701	-79.1713
Smiley	TX	29.2713	-97.6376
Smith	OK	35.4508	-97.457
Smith Center	KS	39.7739	-98.7835
Smith Corner	CA	35.4788	-119.2771
Smith Corner	PA	40.3575	-78.4862
Smith Island	MD	37.9772	-76.0288
Smith Mills	MA	41.6467	-70.9984
Smith River	CA	41.9238	-124.1478
Smith Valley	NV	38.7869	-119.3687
Smithboro	IL	38.8946	-89.3399
Smithers	WV	38.1658	-81.2975
Smithfield	IL	40.4744	-90.2949
Smithfield	KY	38.3866	-85.2548
Smithfield	NC	35.5238	-78.3522
Smithfield	NE	40.5733	-99.7409
Smithfield	PA	39.8022	-79.8087
Smithfield	UT	41.8355	-111.8275
Smithfield	VA	36.9724	-76.6142
Smithfield	WV	39.4949	-80.56
Smithland	IA	42.2289	-95.9316
Smithland	KY	37.1388	-88.4048
Smiths Ferry	ID	44.2992	-116.0784
Smiths Grove	KY	37.0502	-86.2081
Smiths Station	AL	32.5229	-85.0994
Smithsburg	MD	39.6547	-77.5799
Smithton	IL	38.4143	-89.9901
Smithton	MO	38.6807	-93.0924
Smithton	PA	40.1538	-79.7417
Smithtown	NC	36.2331	-80.5712
Smithtown	NY	40.8575	-73.2167
Smithville	AR	36.0799	-91.3027
Smithville	GA	31.9011	-84.2552
Smithville	IL	40.659	-89.8031
Smithville	MO	39.3969	-94.571
Smithville	MS	34.068	-88.3982
Smithville	NJ	39.4949	-74.4786
Smithville	OH	40.8625	-81.8605
Smithville	OK	34.4728	-94.6465
Smithville	TN	35.9584	-85.8211
Smithville	TX	30.008	-97.1523
Smithville Flats	NY	42.3943	-75.8106
Smithville-Sanders	IN	39.0597	-86.5108
Smithwick	SD	43.2976	-103.2163
Smoaks	SC	33.0895	-80.8142
Smock	PA	39.9997	-79.7774
Smoke Rise	AL	33.8799	-86.8247
Smoketown	PA	40.0362	-76.2045
Smolan	KS	38.7381	-97.6844
Smoot	WY	42.6184	-110.9155
Smyer	TX	33.5874	-102.1635
Smyrna	DE	39.2953	-75.6087
Smyrna	GA	33.8626	-84.5161
Smyrna	NY	42.6869	-75.5687
Smyrna	SC	35.042	-81.4094
Smyrna	TN	35.969	-86.5286
Snake Creek	OK	36.1786	-95.0937
Snead	AL	34.1162	-86.3909
Sneads	FL	30.7086	-84.9256
Sneads Ferry	NC	34.5552	-77.3776
Sneedville	TN	36.5357	-83.21
Snelling	CA	37.5245	-120.4363
Snelling	SC	33.2443	-81.475
Snellville	GA	33.8602	-84.0063
Snohomish	WA	47.9289	-122.0927
Snook	TX	30.491	-96.4725
Snoqualmie	WA	47.5432	-121.8686
Snoqualmie Pass	WA	47.4014	-121.411
Snover	MI	43.4548	-82.9607
Snow Hill	MD	38.1725	-75.3904
Snow Hill	NC	35.4505	-77.6768
Snow Lake	IN	41.7301	-85.0295
Snow Lake Shores	MS	34.8213	-89.2381
Snow Shoe	PA	41.0277	-77.9497
Snowflake	AZ	34.5215	-110.0912
Snowmass	CO	39.2169	-106.944
Snowslip	MT	48.2648	-113.4459
Snowville	UT	41.9728	-112.7164
Snowville	VA	37.0216	-80.5794
Snyder	CO	40.3308	-103.592
Snyder	NE	41.7046	-96.7868
Snyder	OK	34.6554	-98.9534
Snyder	TX	32.7136	-100.9119
Snydertown	PA	40.8727	-76.6735
Snyderville	UT	40.7041	-111.5434
So-Hi	AZ	35.2527	-114.1415
Soap Lake	WA	47.3911	-119.4846
Sobieski	MN	45.923	-94.482
Sobieski	WI	44.7227	-88.0659
Socastee	SC	33.6874	-79.0089
Social Circle	GA	33.6461	-83.7128
Society Hill	SC	34.5098	-79.8535
Socorro	NM	34.0545	-106.9062
Socorro	TX	31.6385	-106.2574
Soda Bay	CA	39.0024	-122.7795
Soda Springs	CA	39.3248	-120.3787
Soda Springs	ID	42.6579	-111.5861
Sodaville	OR	44.483	-122.8691
Soddy-Daisy	TN	35.2616	-85.1721
Sodus	NY	43.2371	-77.0628
Sodus Point	NY	43.2645	-76.996
Soham	NM	35.4169	-105.4985
Solana	FL	26.9372	-82.0297
Solana Beach	CA	32.9913	-117.2581
Soldier	IA	41.9843	-95.7804
Soldier	KS	39.5372	-95.9656
Soldier Creek	SD	43.3326	-100.8968
Soldiers Grove	WI	43.3923	-90.7734
Soldotna	AK	60.4853	-151.069
Soledad	CA	36.4345	-121.3178
Solen	ND	46.3873	-100.7956
Solis	TX	26.1791	-97.8495
Solomon	AZ	32.8138	-109.6289
Solomon	KS	38.9215	-97.3692
Solomons	MD	38.3391	-76.4619
Solon	IA	41.8068	-91.4989
Solon	OH	41.386	-81.4408
Solon Mills	IL	42.4421	-88.2764
Solon Springs	WI	46.3478	-91.8294
Solsberry	IN	39.0826	-86.7635
Solvang	CA	34.5938	-120.1397
Solvay	NY	43.0571	-76.2123
Solway	MN	47.521	-95.1303
Sombrillo	NM	35.9802	-106.0352
Somerdale	NJ	39.8454	-75.0217
Somers	CT	41.9917	-72.4451
Somers	IA	42.3787	-94.431
Somers	MT	48.0824	-114.2319
Somers	WI	42.6432	-87.8922
Somers Point	NJ	39.3172	-74.6064
Somerset	CO	38.9288	-107.465
Somerset	IN	40.6703	-85.8312
Somerset	KS	38.6049	-94.7794
Somerset	KY	37.0865	-84.6054
Somerset	MA	41.7385	-71.1651
Somerset	MD	38.9666	-77.0963
Somerset	NJ	40.5085	-74.5002
Somerset	OH	39.8066	-82.2996
Somerset	PA	40.005	-79.0779
Somerset	TX	29.2286	-98.6569
Somerset	WI	45.1257	-92.673
Somersworth	NH	43.2535	-70.8879
Somerton	AZ	32.6018	-114.6963
Somerville	AL	34.4671	-86.7912
Somerville	IN	38.2797	-87.3757
Somerville	MA	42.3904	-71.101
Somerville	NJ	40.5697	-74.6077
Somerville	OH	39.5638	-84.6393
Somerville	TN	35.2322	-89.3754
Somerville	TX	30.3454	-96.5309
Somis	CA	34.2653	-118.9984
Somonauk	IL	41.6347	-88.6875
Sonoita	AZ	31.6656	-110.6391
Sonoma	CA	38.2903	-122.4598
Sonoma State University	CA	38.3406	-122.6729
Sonora	CA	37.9817	-120.3828
Sonora	KY	37.5323	-85.8956
Sonora	TX	30.5707	-100.6418
Sonterra	TX	30.8074	-97.5968
Sopchoppy	FL	30.0599	-84.4854
Soper	OK	34.0321	-95.6966
Soperton	GA	32.3783	-82.594
Sophia	WV	37.7073	-81.2536
Soquel	CA	36.9978	-121.9482
Sorento	IL	39.0008	-89.5748
Sorgho	KY	37.7459	-87.2129
Sorrel	LA	29.8884	-91.6266
Sorrento	FL	28.8091	-81.5636
Sorrento	LA	30.1836	-90.8666
Soso	MS	31.7503	-89.2769
Soudan	MN	47.813	-92.2356
Soudersburg	PA	40.0153	-76.1536
Souderton	PA	40.311	-75.3224
Soulsbyville	CA	37.9913	-120.2628
Sound Beach	NY	40.9629	-72.9708
Sour John	OK	35.6206	-95.1433
Sour Lake	TX	30.1377	-94.4043
Souris	ND	48.91	-100.6826
South Acomita	NM	35.0533	-107.5723
South Alamo	TX	26.1518	-98.1079
South Amana	IA	41.7704	-91.9599
South Amboy	NJ	40.4864	-74.2788
South Amherst	OH	41.3462	-82.2353
South Apopka	FL	28.6568	-81.5057
South Ashburnham	MA	42.6211	-71.9434
South Barre	VT	44.1607	-72.5023
South Barrington	IL	42.089	-88.1572
South Bay	FL	26.6884	-80.7355
South Beach	FL	27.5755	-80.3334
South Beloit	IL	42.4848	-89.0274
South Bend	IN	41.6766	-86.2688
South Bend	NE	41.0036	-96.2485
South Bend	WA	46.6699	-123.8018
South Berwick	ME	43.23	-70.7981
South Bethany	DE	38.5163	-75.0581
South Bethlehem	PA	40.9992	-79.3395
South Bloomfield	OH	39.717	-82.9933
South Blooming Grove	NY	41.3737	-74.167
South Boardman	MI	44.6355	-85.2874
South Boston	VA	36.7118	-78.9134
South Bound Brook	NJ	40.5539	-74.5275
South Bradenton	FL	27.4606	-82.5847
South Brooksville	FL	28.5142	-82.4376
South Browning	MT	48.5458	-113.0116
South Burlington	VT	44.4365	-73.1826
South Cairo	NY	42.2684	-73.9558
South Canal	OH	41.1719	-80.9927
South Carrollton	KY	37.3353	-87.1402
South Carthage	TN	36.2397	-85.9575
South Center	IN	41.4751	-86.6477
South Charleston	OH	39.8248	-83.6437
South Charleston	WV	38.3408	-81.7108
South Chicago Heights	IL	41.4834	-87.6372
South Cle Elum	WA	47.1862	-120.9525
South Cleveland	TN	35.1093	-84.9097
South Coatesville	PA	39.9717	-75.8118
South Coffeyville	OK	36.9921	-95.6218
South Congaree	SC	33.9095	-81.1375
South Connellsville	PA	39.9925	-79.5755
South Corning	NY	42.1262	-77.0356
South Coventry	CT	41.7568	-72.3017
South Creek	WA	47.0004	-122.3913
South Dayton	NY	42.3628	-79.051
South Daytona	FL	29.1662	-81.0055
South Deerfield	MA	42.4814	-72.5898
South Dennis	MA	41.7041	-70.1507
South Dennis	NJ	39.1702	-74.8044
South Dos Palos	CA	36.9707	-120.6467
South Duxbury	MA	42.0181	-70.6897
South Edmeston	NY	42.6854	-75.3114
South El Monte	CA	34.0504	-118.0484
South Elgin	IL	41.9903	-88.3143
South Eliot	ME	43.1351	-70.7932
South End	MN	47.3231	-95.4788
South English	IA	41.4522	-92.0903
South Euclid	OH	41.524	-81.5245
South Fallsburg	NY	41.7039	-74.6326
South Farmingdale	NY	40.7169	-73.4486
South Floral Park	NY	40.7135	-73.7004
South Fork	CO	37.6692	-106.6429
South Fork	MO	36.638	-91.9548
South Fork	PA	40.362	-78.7896
South Fork Estates	TX	27.2697	-98.724
South Frydek	TX	29.7352	-96.0769
South Fulton	GA	33.6357	-84.5834
South Fulton	TN	36.4933	-88.8837
South Gate	CA	33.9442	-118.1928
South Gate Ridge	FL	27.2845	-82.4966
South Gifford	MO	40.0275	-92.685
South Glastonbury	MT	45.3121	-110.808
South Glens Falls	NY	43.2944	-73.6336
South Gorin	MO	40.3585	-92.0254
South Greeley	WY	41.0931	-104.8066
South Greenfield	MO	37.3761	-93.8409
South Greensburg	PA	40.2782	-79.5474
South Gull Lake	MI	42.3865	-85.4063
South Haven	IN	41.5387	-87.1404
South Haven	KS	37.0495	-97.4013
South Haven	MI	42.4013	-86.2684
South Haven	MN	45.2927	-94.2174
South Heart	ND	46.8681	-102.9905
South Heights	PA	40.5751	-80.2361
South Hempstead	NY	40.6813	-73.6233
South Henderson	NC	36.3033	-78.4059
South Hero	VT	44.6484	-73.3013
South Highpoint	FL	27.9124	-82.7106
South Hill	NY	42.4103	-76.4921
South Hill	VA	36.7257	-78.1289
South Hill	WA	47.1207	-122.2853
South Hills	MT	46.5564	-111.9975
South Holland	IL	41.5984	-87.6027
South Hooksett	NH	43.0278	-71.4268
South Houston	TX	29.661	-95.2284
South Huntington	NY	40.8225	-73.3922
South Hutchinson	KS	38.0231	-97.9448
South Ilion	NY	42.9939	-75.055
South Jacksonville	IL	39.6994	-90.224
South Jordan	UT	40.5569	-111.9786
South Kensington	MD	39.0161	-77.0663
South Komelik	AZ	31.7145	-111.7744
South La Paloma	TX	27.8988	-97.9678
South Lake Tahoe	CA	38.9282	-119.981
South Lakes	AK	61.5876	-149.3155
South Lancaster	MA	42.437	-71.6971
South Lansing	NY	42.5325	-76.4963
South Laurel	MD	39.0615	-76.8462
South Lead Hill	AR	36.3956	-92.9062
South Lebanon	OH	39.3633	-84.2201
South Lebanon	OR	44.5064	-122.9006
South Lima	NY	42.8574	-77.676
South Lincoln	VT	44.0599	-72.9745
South Lineville	MO	40.5786	-93.5241
South Lockport	NY	43.1374	-78.6828
South Londonderry	VT	43.1914	-72.8083
South Lyon	MI	42.461	-83.6532
South Mansfield	LA	32.0171	-93.718
South Miami	FL	25.7085	-80.2951
South Miami Heights	FL	25.5882	-80.3858
South Milford	IN	41.532	-85.2663
South Mills	NC	36.4379	-76.3307
South Milwaukee	WI	42.9126	-87.8623
South Monroe	MI	41.8927	-83.4186
South Monrovia Island	CA	34.1234	-117.9959
South Montrose	PA	41.7956	-75.8912
South Mound	KS	37.436	-95.2199
South Mount Vernon	OH	40.3824	-82.5019
South Mountain	TX	31.4398	-97.6793
South Naknek	AK	58.6755	-156.9941
South New Castle	PA	40.9747	-80.3456
South Ogden	UT	41.1722	-111.9577
South Oroville	CA	39.4766	-121.5439
South Padre Island	TX	26.1205	-97.1707
South Palm Beach	FL	26.5904	-80.038
South Paris	ME	44.2178	-70.513
South Park	WY	43.4255	-110.7985
South Park View	KY	38.1184	-85.72
South Pasadena	CA	34.109	-118.1566
South Pasadena	FL	27.7529	-82.7393
South Patrick Shores	FL	28.2045	-80.6112
South Pekin	IL	40.4955	-89.6524
South Philipsburg	PA	40.887	-78.2186
South Pittsburg	TN	35.0112	-85.7182
South Plainfield	NJ	40.5744	-74.4148
South Point	OH	38.4222	-82.5791
South Point	TX	25.87	-97.3812
South Portland	ME	43.6314	-70.286
South Pottstown	PA	40.2356	-75.663
South Prairie	WA	47.1354	-122.0966
South Range	MI	47.0703	-88.644
South Renovo	PA	41.3247	-77.7423
South Riding	VA	38.9117	-77.5133
South River	NJ	40.4457	-74.3785
South River	NM	36.7859	-108.0577
South Rockwood	MI	42.0604	-83.2715
South Rosemary	NC	36.4534	-77.7134
South Roxana	IL	38.8106	-90.0599
South Royalton	VT	43.8071	-72.5123
South Run	VA	38.7483	-77.2732
South Russell	OH	41.4338	-81.328
South Salem	OH	39.3372	-83.3071
South Salt Lake	UT	40.7056	-111.8986
South San Francisco	CA	37.6551	-122.3762
South San Gabriel	CA	34.0478	-118.0957
South San Jose Hills	CA	34.0123	-117.9044
South Sarasota	FL	27.2863	-82.5331
South Seaville	NJ	39.1866	-74.7536
South Shaftsbury	VT	42.9406	-73.1946
South Shore	KY	38.7219	-82.9642
South Shore	SD	45.1015	-96.9301
South Sioux	NE	42.463	-96.4132
South Solon	OH	39.7373	-83.6126
South St. Paul	MN	44.888	-93.0405
South Sumter	SC	33.8853	-80.3376
South Taft	CA	35.1293	-119.4575
South Temple	PA	40.3988	-75.9225
South Toledo Bend	TX	31.1635	-93.6019
South Toms River	NJ	39.9391	-74.207
South Tucson	AZ	32.1955	-110.9692
South Union	SC	34.5595	-83.049
South Uniontown	PA	39.8939	-79.7466
South Vacherie	LA	29.9402	-90.6877
South Valley	NM	35.0086	-106.6822
South Valley Stream	NY	40.6558	-73.7185
South Van Horn	AK	64.8097	-147.7878
South Venice	FL	27.0447	-82.4158
South Vienna	OH	39.9293	-83.6139
South Vinemont	AL	34.2356	-86.864
South Wallins	KY	36.8109	-83.4
South Waverly	PA	41.9942	-76.5444
South Wayne	WI	42.5676	-89.8761
South Weber	UT	41.1342	-111.9388
South Webster	OH	38.817	-82.7325
South Weldon	NC	36.4136	-77.6024
South Wenatchee	WA	47.3944	-120.2893
South Whitley	IN	41.084	-85.6245
South Whittier	CA	33.9331	-118.0308
South Willard	UT	41.3583	-112.0409
South Williamson	KY	37.6632	-82.2878
South Williamsport	PA	41.2294	-77.0005
South Wilmington	IL	41.1745	-88.2795
South Wilton	CT	41.1723	-73.417
South Windham	CT	41.6842	-72.1825
South Windham	ME	43.7388	-70.4219
South Woodstock	CT	41.9296	-71.9556
South Woodstock	VT	43.5602	-72.527
South Yarmouth	MA	41.6671	-70.2008
South Zanesville	OH	39.9036	-82.0179
Southampton	NY	40.8766	-72.4031
Southampton Meadows	VA	36.5916	-76.9293
Southaven	MS	34.951	-89.9777
Southbridge	MA	42.0597	-72.0339
Southchase	FL	28.3792	-81.3903
Southeast Arcadia	FL	27.1862	-81.8521
Southern Gateway	VA	38.3448	-77.5029
Southern Pines	NC	35.1904	-79.3959
Southern Shops	SC	34.9821	-81.9909
Southern Shores	NC	36.1167	-75.733
Southern Ute	CO	37.0749	-107.5933
Southern View	IL	39.7546	-89.6517
Southfield	MI	42.4746	-83.2595
Southgate	FL	27.3048	-82.5123
Southgate	KY	39.0641	-84.4706
Southgate	MI	42.2047	-83.2057
Southlake	TX	32.9545	-97.1489
Southmayd	TX	33.6231	-96.7082
Southmont	NC	35.6504	-80.276
Southmont	PA	40.3108	-78.9327
Southold	NY	41.0654	-72.4298
Southpointe	PA	40.2973	-80.1822
Southport	CT	41.1349	-73.2871
Southport	IN	39.66	-86.1171
Southport	NC	33.9333	-78.0085
Southport	NY	42.0647	-76.8225
Southside	AL	33.8908	-86.018
Southside	AR	35.7202	-91.6302
Southside Chesconessex	VA	37.744	-75.7787
Southside Place	TX	29.7087	-95.4355
Southview	PA	40.332	-80.2561
Southwest	MO	36.5173	-94.6075
Southwest Greensburg	PA	40.2919	-79.5478
Southwest Harbor	ME	44.2784	-68.3286
Southwest Ranches	FL	26.0497	-80.3738
Southwest Sandhill	TX	31.5569	-102.9066
Southwood Acres	CT	41.9582	-72.5726
Southworth	WA	47.5138	-122.5322
Spackenkill	NY	41.654	-73.9114
Spade	TX	33.926	-102.1542
Spalding	NE	41.6893	-98.3626
Spanaway	WA	47.0981	-122.4234
Spangle	WA	47.4299	-117.3812
Spanish Fork	UT	40.1104	-111.6411
Spanish Fort	AL	30.723	-87.8659
Spanish Lake	MO	38.7885	-90.2078
Spanish Springs	NV	39.655	-119.6688
Spanish Valley	UT	38.4743	-109.421
Sparkill	NY	41.0289	-73.9333
Sparkman	AR	33.9172	-92.85
Sparks	GA	31.169	-83.4412
Sparks	NV	39.5743	-119.7152
Sparks	OK	35.6109	-96.8185
Sparks	TX	31.6727	-106.2398
Sparland	IL	41.0296	-89.4412
Sparrow Bush	NY	41.4009	-74.7079
Sparrowhawk	OK	35.9706	-94.8928
Sparta	GA	33.2779	-82.9698
Sparta	IL	38.1394	-89.7305
Sparta	KY	38.6954	-84.9061
Sparta	MI	43.1567	-85.711
Sparta	MO	37.0018	-93.0846
Sparta	NC	36.503	-81.1226
Sparta	OH	40.3944	-82.6996
Sparta	TN	35.9347	-85.4726
Sparta	WI	43.9382	-90.8127
Spartanburg	IN	40.0673	-84.8523
Spartanburg	SC	34.9456	-81.9259
Spartansburg	PA	41.8232	-79.6818
Spaulding	CA	40.6557	-120.7863
Spaulding	IL	39.8662	-89.5451
Spaulding	OK	35.0131	-96.4404
Spavinaw	OK	36.3939	-95.0502
Spearfish	SD	44.4921	-103.8197
Spearman	TX	36.1982	-101.1943
Spearsville	LA	32.932	-92.6001
Spearville	KS	37.8481	-99.7547
Speculator	NY	43.576	-74.3562
Speed	KS	39.6763	-99.421
Speed	NC	35.9685	-77.4445
Speedway	IN	39.7937	-86.2475
Speers	PA	40.1224	-79.8806
Spelter	WV	39.3432	-80.3164
Spencer	IA	43.147	-95.1527
Spencer	ID	44.3678	-112.1843
Spencer	IN	39.2862	-86.7725
Spencer	MA	42.2486	-71.9931
Spencer	NC	35.699	-80.4264
Spencer	NE	42.8756	-98.6999
Spencer	NY	42.2151	-76.4947
Spencer	OH	41.0978	-82.1218
Spencer	OK	35.5108	-97.3716
Spencer	SD	43.7275	-97.5911
Spencer	TN	35.7392	-85.4561
Spencer	WI	44.7536	-90.2985
Spencer	WV	38.8	-81.3534
Spencer Mountain	NC	35.3086	-81.1134
Spencerport	NY	43.1884	-77.8074
Spencerville	IN	41.2796	-84.9291
Spencerville	MD	39.12	-76.9835
Spencerville	NM	36.8296	-108.0616
Spencerville	OH	40.708	-84.3532
Sperry	IA	40.962	-91.1641
Sperry	OK	36.2977	-95.9957
Sperryville	VA	38.6555	-78.2361
Spiceland	IN	39.8431	-85.4261
Spicer	MN	45.2336	-94.94
Spickard	MO	40.2432	-93.5922
Spillertown	IL	37.7652	-88.9239
Spillville	IA	43.2028	-91.9522
Spindale	NC	35.3597	-81.9232
Spink Colony	SD	44.7449	-98.2892
Spinnerstown	PA	40.4431	-75.4491
Spirit Lake	IA	43.4167	-95.1131
Spirit Lake	ID	47.9658	-116.8698
Spiritwood	ND	46.9343	-98.4933
Spiritwood Lake	ND	47.0796	-98.5859
Spiro	OK	35.2405	-94.6243
Spivey	KS	37.4484	-98.1657
Spivey's Corner	NC	35.1982	-78.4826
Splendora	TX	30.2284	-95.1624
Spofford	TX	29.1731	-100.4113
Spokane	LA	31.7041	-91.4605
Spokane	MO	36.8669	-93.2871
Spokane	WA	47.6669	-117.4333
Spokane Creek	MT	46.5343	-111.7391
Spokane Valley	WA	47.6634	-117.2328
Spooner	WI	45.8259	-91.8861
Sportmans Shores	OK	36.464	-95.0829
Sportsmans Park	OR	45.2195	-121.3956
Sportsmen Acres	OK	36.2456	-95.2517
Spotswood	NJ	40.3936	-74.3927
Spotsylvania Courthouse	VA	38.1994	-77.589
Spottsville	KY	37.8552	-87.4193
Spout Springs	NC	35.2736	-79.0456
Sprague	NE	40.6266	-96.7447
Sprague	WA	47.3049	-117.9713
Sprague	WV	37.7938	-81.1822
Sprague River	OR	42.4566	-121.5021
Spragueville	IA	42.0715	-90.4327
Spray	OR	44.8331	-119.7941
Spreckels	CA	36.6247	-121.6465
Spring	PA	40.1769	-75.5465
Spring	TN	35.6864	-84.8642
Spring	TX	30.0622	-95.384
Spring	UT	39.4799	-111.4918
Spring Arbor	MI	42.2068	-84.5549
Spring Bay	IL	40.8212	-89.5311
Spring Branch	TX	29.8763	-98.4085
Spring Church	PA	40.6056	-79.4844
Spring Creek	NV	40.7441	-115.598
Spring Creek	SD	43.1154	-101.0307
Spring Creek Colony	MT	47.154	-109.6207
Spring Creek Colony	SD	45.9077	-98.8806
Spring Drive Mobile Home Park	PA	40.307	-78.33
Spring Gap	MD	39.5653	-78.7053
Spring Garden	AL	33.973	-85.5558
Spring Garden	CA	39.892	-120.7866
Spring Gardens	TX	27.7615	-97.7419
Spring Glen	UT	39.656	-110.8461
Spring Green	WI	43.1776	-90.0688
Spring Grove	IL	42.4507	-88.2402
Spring Grove	IN	39.8472	-84.8912
Spring Grove	MN	43.5608	-91.637
Spring Grove	PA	39.8809	-76.864
Spring Hill	FL	28.4792	-82.5297
Spring Hill	IA	41.4122	-93.6501
Spring Hill	IN	39.8346	-86.1926
Spring Hill	KS	38.7567	-94.821
Spring Hill	MN	45.5232	-94.8317
Spring Hill	PA	40.3704	-78.6692
Spring Hill	TN	35.7466	-86.9168
Spring Hope	NC	35.9441	-78.109
Spring House	PA	40.1772	-75.2195
Spring Lake	FL	28.4984	-82.2941
Spring Lake	IN	39.7772	-85.8559
Spring Lake	MI	43.0735	-86.1941
Spring Lake	NC	35.1846	-78.9947
Spring Lake	NJ	40.1538	-74.0269
Spring Lake	UT	40.0085	-111.7506
Spring Lake Colony	SD	44.2349	-97.1748
Spring Lake Heights	NJ	40.1495	-74.0462
Spring Lake Park	MN	45.1159	-93.2452
Spring Mill	KY	38.1436	-85.6316
Spring Mills	PA	40.8534	-77.5653
Spring Mount	PA	40.2744	-75.4691
Spring Park	MN	44.9359	-93.6301
Spring Ridge	FL	29.8218	-82.7245
Spring Ridge	MD	39.405	-77.3399
Spring Ridge	PA	40.3533	-75.9892
Spring Valley	AZ	34.3452	-112.1592
Spring Valley	CA	32.7299	-116.9764
Spring Valley	IL	41.3229	-89.1834
Spring Valley	KY	38.2969	-85.6101
Spring Valley	MN	43.6888	-92.3898
Spring Valley	NV	36.0952	-115.2636
Spring Valley	NY	41.1146	-74.0487
Spring Valley	OH	39.6111	-84.0079
Spring Valley	TX	29.7898	-95.504
Spring Valley	WI	44.8523	-92.2429
Spring Valley Colony	SD	44.0395	-98.8813
Spring Valley Lake	CA	34.4968	-117.2676
Springboro	OH	39.5622	-84.2336
Springboro	PA	41.8006	-80.3717
Springbrook	IA	42.1657	-90.4791
Springbrook	ND	48.2521	-103.4617
Springbrook	WI	45.9469	-91.689
Springdale	AR	36.1914	-94.1551
Springdale	MD	38.9358	-76.8442
Springdale	MT	45.7381	-110.2235
Springdale	NC	35.2903	-81.1453
Springdale	NJ	39.8762	-74.9721
Springdale	OH	39.2906	-84.4758
Springdale	PA	40.5408	-79.781
Springdale	SC	34.6904	-80.7763
Springdale	UT	37.1817	-113.005
Springdale	WA	48.0572	-117.7466
Springdale Colony	MT	46.4618	-111.0191
Springer	NM	36.3654	-104.6002
Springer	OK	34.2956	-97.1175
Springerton	IL	38.1786	-88.3552
Springerville	AZ	34.1719	-109.3069
Springfield	AR	35.2729	-92.555
Springfield	CO	37.4049	-102.6189
Springfield	FL	30.1712	-85.6122
Springfield	GA	32.3616	-81.2982
Springfield	IL	39.7911	-89.6446
Springfield	KY	37.6939	-85.2229
Springfield	LA	30.4256	-90.5444
Springfield	MA	42.1155	-72.54
Springfield	MI	42.3241	-85.2354
Springfield	MN	44.2372	-94.9819
Springfield	MO	37.1942	-93.2926
Springfield	NE	41.1072	-96.1485
Springfield	NJ	40.7061	-74.313
Springfield	OH	39.9289	-83.7942
Springfield	OR	44.0538	-122.9811
Springfield	SC	33.4967	-81.2795
Springfield	SD	42.8623	-97.8965
Springfield	TN	36.4936	-86.8722
Springfield	VA	38.7816	-77.1839
Springfield	VT	43.2966	-72.4819
Springfield	WI	42.6407	-88.4135
Springfield	WV	39.4436	-78.6976
Springfield Center	NY	42.835	-74.8721
Springhill	FL	30.7472	-86.9225
Springhill	LA	33.0019	-93.4615
Springhill	MT	45.8842	-111.0817
Springlake	TX	34.2316	-102.3057
Springmont	PA	40.3274	-76.0042
Springport	IN	40.0472	-85.3926
Springport	MI	42.3783	-84.6965
Springs	NY	41.0311	-72.1597
Springtown	AR	36.2603	-94.4238
Springtown	TX	32.9693	-97.6804
Springview	NE	42.8249	-99.7475
Springville	AL	33.7405	-86.4841
Springville	CA	36.1209	-118.8228
Springville	IA	42.0405	-91.4612
Springville	NY	42.5081	-78.6694
Springville	PA	41.6945	-75.927
Springville	UT	40.1643	-111.6195
Springville	VA	37.1876	-81.3902
Springwater	NY	42.635	-77.5964
Springwater Colony	MT	46.4569	-109.7532
Sproul	PA	40.2723	-78.4582
Spruce Pine	AL	34.3929	-87.7296
Spruce Pine	NC	35.914	-82.0697
Spry	PA	39.9125	-76.6863
Spur	TX	33.4766	-100.8502
Spurgeon	IN	38.2555	-87.2595
Spurgeon	TN	36.4444	-82.4613
Square Butte	MT	47.5142	-110.1991
Squaw Lake	MN	47.6207	-94.1374
Squaw Valley	CA	36.7191	-119.2027
Squirrel Mountain Valley	CA	35.6175	-118.4047
St. Albans	VT	44.8115	-73.0845
St. Albans	WV	38.3776	-81.8193
St. Andrews	SC	34.0511	-81.1056
St. Ann	MO	38.7266	-90.3872
St. Ann Highlands	CO	39.9873	-105.4558
St. Anne	IL	41.0235	-87.717
St. Ansgar	IA	43.3799	-92.9178
St. Anthony	IA	42.1235	-93.1975
St. Anthony	ID	43.9661	-111.6845
St. Anthony	IN	38.3187	-86.8231
St. Anthony	MN	45.0303	-93.2154
St. Augusta	MN	45.4502	-94.1938
St. Augustine	FL	29.8962	-81.3111
St. Augustine	IL	40.7213	-90.4069
St. Augustine Beach	FL	29.8416	-81.271
St. Augustine Shores	FL	29.8058	-81.3122
St. Augustine South	FL	29.8448	-81.3162
St. Benedict	IA	43.044	-94.061
St. Benedict	KS	39.8929	-96.1029
St. Benedict	PA	40.6299	-78.7245
St. Bernard	OH	39.1717	-84.4941
St. Bernice	IN	39.7096	-87.5199
St. Bonaventure	NY	42.0794	-78.4742
St. Bonifacius	MN	44.9051	-93.7483
St. Catharine	MO	39.7978	-92.9956
St. Charles	AR	34.373	-91.1374
St. Charles	IA	41.2872	-93.8075
St. Charles	ID	42.1118	-111.3903
St. Charles	IL	41.9194	-88.3107
St. Charles	KY	37.1905	-87.5497
St. Charles	MI	43.2983	-84.1476
St. Charles	MN	43.9687	-92.0593
St. Charles	MO	38.7957	-90.5154
St. Charles	SC	34.0806	-80.2249
St. Charles	SD	43.0881	-99.0949
St. Charles	VA	36.8051	-83.0573
St. Clair	MI	42.8265	-82.4924
St. Clair	MN	44.0839	-93.8605
St. Clair	MO	38.3466	-90.9936
St. Clair	PA	40.7211	-76.1903
St. Clair Shores	MI	42.493	-82.8909
St. Clairsville	OH	40.0783	-80.8992
St. Clairsville	PA	40.1559	-78.5108
St. Clement	MO	39.2805	-91.2118
St. Cloud	FL	28.2352	-81.284
St. Cloud	MN	45.5267	-94.171
St. Cloud	MO	38.1732	-91.2128
St. Cloud	WI	43.8224	-88.1717
St. Croix Falls	WI	45.4114	-92.6247
St. David	AZ	31.886	-110.2215
St. David	IL	40.492	-90.0525
St. Davids	PA	40.0388	-75.3739
St. Donatus	IA	42.3624	-90.5422
St. Edward	NE	41.5714	-97.8612
St. Elizabeth	MO	38.2561	-92.2664
St. Elmo	IL	39.0218	-88.8514
St. Florian	AL	34.8741	-87.6237
St. Francis	AR	36.4549	-90.1422
St. Francis	KS	39.7715	-101.8014
St. Francis	MN	45.394	-93.3941
St. Francis	SD	43.1426	-100.9028
St. Francis	WI	42.971	-87.8717
St. Francisville	IL	38.5919	-87.6475
St. Francisville	LA	30.7842	-91.3764
St. Francisville	MO	40.4423	-91.5761
St. Gabriel	LA	30.2552	-91.1004
St. George	AK	56.571	-169.6599
St. George	KS	39.1926	-96.4183
St. George	MO	38.5375	-90.3121
St. George	SC	33.1861	-80.5795
St. George	UT	37.077	-113.5765
St. George	VT	44.3797	-73.1316
St. George	WV	39.1666	-79.6968
St. George Island	FL	29.6521	-84.8898
St. George Island	MD	38.1155	-76.477
St. Georges	DE	39.5591	-75.6487
St. Hedwig	TX	29.4202	-98.207
St. Helen	MI	44.3587	-84.4118
St. Helena	CA	38.5128	-122.4681
St. Helena	NC	34.5166	-77.9174
St. Helena	NE	42.8107	-97.2489
St. Helens	OR	45.8568	-122.8163
St. Henry	OH	40.4203	-84.6315
St. Hilaire	MN	48.0132	-96.2136
St. Ignace	MI	45.8872	-84.7317
St. Ignatius	MT	47.3183	-114.0954
St. Jacob	IL	38.718	-89.7633
St. James	FL	26.5426	-82.102
St. James	LA	30.0186	-90.8509
St. James	MD	39.5738	-77.7482
St. James	MI	45.7427	-85.5301
St. James	MN	43.9834	-94.6254
St. James	MO	38.0024	-91.6134
St. James	NC	33.9444	-78.1003
St. James	NY	40.8764	-73.1521
St. Jo	TX	33.695	-97.5231
St. Joe	AR	36.026	-92.8013
St. Joe	IN	41.3147	-84.9011
St. John	IN	41.4418	-87.4678
St. John	KS	38.0	-98.7611
St. John	MO	38.7148	-90.3463
St. John	ND	48.9438	-99.7131
St. John	WA	47.0915	-117.5887
St. John Fisher College	NY	43.1143	-77.5107
St. John's University	MN	45.5797	-94.3919
St. Johns	AZ	34.5004	-109.3769
St. Johns	IL	38.0349	-89.2386
St. Johns	MI	43.0005	-84.5555
St. Johns	OH	40.5555	-84.0802
St. Johnsbury	VT	44.4304	-72.0086
St. Johnsville	NY	43.0006	-74.676
St. Joseph	IA	42.9123	-94.2309
St. Joseph	IL	40.1147	-88.0356
St. Joseph	KY	37.6923	-87.3285
St. Joseph	LA	31.9203	-91.24
St. Joseph	MI	42.0997	-86.4888
St. Joseph	MN	45.5651	-94.3021
St. Joseph	MO	39.7595	-94.8211
St. Joseph	TN	35.033	-87.5008
St. Joseph	WI	43.7855	-91.0436
St. Lawrence	PA	40.3259	-75.8638
St. Lawrence	SD	44.5166	-98.9379
St. Leo	FL	28.3361	-82.2582
St. Leo	MN	44.7173	-96.0526
St. Leon	IN	39.2995	-84.9665
St. Leonard	MD	38.4674	-76.4986
St. Libory	IL	38.3631	-89.7181
St. Libory	NE	41.0821	-98.3591
St. Louis	MI	43.4085	-84.6112
St. Louis	MO	38.6357	-90.2446
St. Louis	OK	35.0813	-96.8598
St. Louis Park	MN	44.9487	-93.365
St. Louisville	OH	40.1711	-82.4181
St. Lucas	IA	43.0665	-91.9341
St. Lucie	FL	27.4999	-80.3418
St. Marie	MT	48.4053	-106.4985
St. Maries	ID	47.3146	-116.5722
St. Marks	FL	30.1661	-84.2083
St. Marks	KS	37.7393	-97.5591
St. Martin	MN	45.5028	-94.6677
St. Martin	MS	30.4381	-88.8617
St. Martin	OH	39.2118	-83.8844
St. Martins	MO	38.5983	-92.3344
St. Martinville	LA	30.127	-91.8311
St. Mary	KY	37.5825	-85.3415
St. Mary	MO	37.8738	-89.9497
St. Mary	MT	48.7429	-113.4275
St. Mary of the Woods	IN	39.5122	-87.4645
St. Mary's	AK	62.0628	-163.2443
St. Mary's	CO	39.8165	-105.6471
St. Marys	GA	30.7542	-81.5726
St. Marys	IA	41.3077	-93.7338
St. Marys	KS	39.1942	-96.0642
St. Marys	OH	40.5476	-84.3923
St. Marys	PA	41.455	-78.5202
St. Marys	WV	39.3944	-81.2037
St. Marys Point	MN	44.9105	-92.7702
St. Matthews	KY	38.2493	-85.6378
St. Matthews	SC	33.6646	-80.7788
St. Maurice	LA	31.7613	-92.9389
St. Meinrad	IN	38.1681	-86.8321
St. Michael	AK	63.4585	-162.1345
St. Michael	MN	45.1992	-93.6895
St. Michael	PA	40.3247	-78.7664
St. Michaels	AZ	35.6606	-109.0962
St. Michaels	MD	38.7885	-76.2226
St. Nazianz	WI	44.0073	-87.9248
St. Olaf	IA	42.9268	-91.3877
St. Omer	IN	39.4343	-85.5934
St. Onge	SD	44.5457	-103.7199
St. Paris	OH	40.1269	-83.9644
St. Paul	AK	57.1791	-170.3228
St. Paul	AR	35.8268	-93.7673
St. Paul	IA	40.7678	-91.5164
St. Paul	IN	39.4282	-85.6287
St. Paul	KS	37.5184	-95.1741
St. Paul	MN	44.9489	-93.1041
St. Paul	MO	38.8488	-90.7405
St. Paul	NE	41.2137	-98.4594
St. Paul	OR	45.2122	-122.9772
St. Paul	TX	28.091	-97.5632
St. Paul	VA	36.9067	-82.317
St. Paul Park	MN	44.8357	-92.9941
St. Pauls	NC	34.8092	-78.9766
St. Pete Beach	FL	27.7168	-82.7396
St. Peter	IL	38.8676	-88.8504
St. Peter	MN	44.3293	-93.9677
St. Peter	WI	43.8383	-88.3433
St. Peters	MO	38.7816	-90.6042
St. Petersburg	FL	27.7627	-82.6441
St. Petersburg	PA	41.161	-79.6545
St. Pierre	MT	48.2439	-109.8161
St. Regis	MT	47.3049	-115.1039
St. Regis Falls	NY	44.6764	-74.531
St. Regis Park	KY	38.2287	-85.6168
St. Robert	MO	37.8253	-92.152
St. Rosa	MN	45.7268	-94.7137
St. Rose	IL	38.6826	-89.5536
St. Rose	LA	29.9635	-90.3079
St. Simons	GA	31.1801	-81.3854
St. Stephen	MN	45.701	-94.2742
St. Stephen	SC	33.4034	-79.9256
St. Stephens	AL	31.5711	-88.0528
St. Stephens	NC	35.7646	-81.2729
St. Thomas	MO	38.367	-92.216
St. Thomas	ND	48.6192	-97.4471
St. Vincent	MN	48.9691	-97.2263
St. Vincent College	PA	40.2913	-79.4055
St. Wendel	IN	38.105	-87.7
St. Xavier	MT	45.457	-107.725
Staatsburg	NY	41.8533	-73.9222
Stacey Street	FL	26.6978	-80.1239
Stacy	MN	45.3954	-92.986
Stacyville	IA	43.4392	-92.7839
Stafford	KS	37.9624	-98.5993
Stafford	OH	39.7124	-81.2766
Stafford	OR	45.3826	-122.6765
Stafford	TX	29.6257	-95.5657
Stafford Courthouse	VA	38.4149	-77.4157
Stafford Springs	CT	41.9679	-72.3064
Stagecoach	NV	39.3656	-119.3832
Stagecoach	TX	30.1418	-95.7001
Staley	NC	35.7979	-79.5517
Stallings	NC	35.1103	-80.6601
Stallion Springs	CA	35.092	-118.6576
Stamford	CT	41.0796	-73.5461
Stamford	NE	40.1312	-99.5944
Stamford	NY	42.4091	-74.617
Stamford	TX	33.0462	-99.597
Stamford	VT	42.7548	-73.061
Stamping Ground	KY	38.2709	-84.6798
Stamps	AR	33.355	-93.4979
Stanaford	WV	37.812	-81.1449
Stanardsville	VA	38.2991	-78.4368
Stanberry	MO	40.2166	-94.5381
Stanchfield	MN	45.6632	-93.1817
Standard	IL	41.2558	-89.1817
Standing Pine	MS	32.671	-89.4521
Standing Rock	AL	33.0857	-85.2398
Standish	ME	43.7353	-70.5525
Standish	MI	43.9777	-83.964
Stanfield	AZ	32.8794	-111.9628
Stanfield	NC	35.2337	-80.4302
Stanfield	OR	45.7823	-119.2161
Stanford	CA	37.4269	-122.1677
Stanford	IL	40.4322	-89.2208
Stanford	IN	39.0921	-86.6646
Stanford	KY	37.5307	-84.657
Stanford	MT	47.1521	-110.219
Stanhope	IA	42.2889	-93.796
Stanhope	NJ	40.9134	-74.7036
Stanley	IA	42.642	-91.8119
Stanley	ID	44.2118	-114.9341
Stanley	KY	37.8188	-87.2406
Stanley	LA	31.9567	-93.9048
Stanley	NC	35.3547	-81.0918
Stanley	ND	48.3138	-102.3973
Stanley	NM	35.1542	-105.9763
Stanley	VA	38.581	-78.4994
Stanley	WI	44.9594	-90.9437
Stanleytown	VA	36.7515	-79.9524
Stannards	NY	42.0741	-77.9123
Stansberry Lake	WA	47.3829	-122.712
Stansbury Park	UT	40.634	-112.3064
Stanton	CA	33.8002	-117.9934
Stanton	IA	40.9812	-95.1028
Stanton	KY	37.8492	-83.8556
Stanton	MI	43.2932	-85.0796
Stanton	MO	38.2702	-91.1059
Stanton	ND	47.3185	-101.382
Stanton	NE	41.948	-97.2123
Stanton	TN	35.4613	-89.4014
Stanton	TX	32.1317	-101.7925
Stantonsburg	NC	35.6052	-77.8191
Stantonville	TN	35.1569	-88.4302
Stanwood	IA	41.8927	-91.1488
Stanwood	MI	43.5803	-85.4482
Stanwood	WA	48.2451	-122.3422
Staplehurst	NE	40.9747	-97.1732
Staples	CT	41.1554	-73.3256
Staples	MN	46.3722	-94.815
Staples	TX	29.7623	-97.8245
Stapleton	AL	30.7356	-87.7977
Stapleton	GA	33.2169	-82.4672
Stapleton	NE	41.4802	-100.5126
Star	AR	33.9408	-91.84
Star	ID	43.7	-116.4898
Star	IN	40.9725	-86.5542
Star	NC	35.3991	-79.7833
Star	WV	39.6592	-79.9866
Star Harbor	TX	32.1921	-96.0551
Star Junction	PA	40.061	-79.7656
Star Lake	NY	44.1695	-75.0389
Star Prairie	WI	45.1975	-92.5321
Star Valley	AZ	34.2547	-111.2207
Star Valley Ranch	WY	42.9797	-110.9635
Starbrick	PA	41.8414	-79.2128
Starbuck	MN	45.6116	-95.5322
Starbuck	WA	46.5216	-118.1289
Stark	KS	37.6897	-95.1441
Stark	MO	36.8629	-94.1863
Starke	FL	29.9475	-82.1129
Starks	LA	30.3105	-93.6667
Starkville	CO	37.1168	-104.5233
Starkville	MS	33.4633	-88.8278
Starkweather	ND	48.4521	-98.8784
Starr	SC	34.3779	-82.6953
Starr School	MT	48.6048	-113.1422
Starrucca	PA	41.8909	-75.4498
Start	LA	32.4917	-91.8678
Startex	SC	34.9294	-82.0947
Startup	WA	47.8742	-121.7544
State Center	IA	42.0148	-93.1653
State College	PA	40.791	-77.8568
State Line	ID	47.7053	-117.0366
State Line	IN	40.1973	-87.5271
State Line	MS	31.4361	-88.4735
State Line	PA	39.7329	-77.7247
Stateburg	SC	33.9749	-80.5259
Stateline	NV	38.9687	-119.9445
Statesboro	GA	32.4377	-81.7756
Statesville	NC	35.7855	-80.873
Statesville	TN	36.0198	-86.1206
Statham	GA	33.9628	-83.6038
Staunton	IL	39.0117	-89.7907
Staunton	IN	39.4864	-87.1889
Staunton	VA	38.158	-79.0619
Staves	AR	34.0336	-92.2806
Stayton	OR	44.8055	-122.7998
Ste. Genevieve	MO	37.975	-90.05
Ste. Marie	IL	38.93	-88.0277
Steamboat	AZ	35.7526	-109.8506
Steamboat Rock	IA	42.4081	-93.0662
Steamboat Springs	CO	40.4756	-106.8229
Stearns	KY	36.6943	-84.4745
Stebbins	AK	63.4734	-162.26
Stebbins	CA	35.4057	-119.3142
Stedman	NC	35.0135	-78.7001
Steele	AL	33.9414	-86.1921
Steele	MO	36.0948	-89.8621
Steele	ND	46.8568	-99.9181
Steele	NE	40.0366	-97.023
Steele Creek	AK	64.9256	-147.4351
Steeleville	IL	38.0084	-89.6624
Steelton	PA	40.2258	-76.8254
Steelville	MO	37.9696	-91.3546
Steely Hollow	OK	35.9917	-94.9359
Steen	MN	43.5143	-96.2631
Steep Falls	ME	43.7912	-70.6139
Steger	IL	41.4723	-87.6177
Steilacoom	WA	47.1693	-122.5923
Steinauer	NE	40.2074	-96.2329
Steiner Ranch	TX	30.3654	-97.8959
Steinhatchee	FL	29.687	-83.3771
Stella	MO	36.7626	-94.1911
Stella	NE	40.2322	-95.7734
Stella	PR	18.3236	-67.2464
Stem	NC	36.1957	-78.7222
Stendal	IN	38.2672	-87.1463
Stephan	SD	44.2491	-99.4567
Stephen	MN	48.4524	-96.8763
Stephens	AR	33.4209	-93.0696
Stephens	VA	39.0931	-78.2183
Stephenson	MI	45.4137	-87.6091
Stephenville	TX	32.2145	-98.2199
Stepney	CT	41.3244	-73.2684
Stepping Stone	CO	39.5147	-104.8222
Steptoe	WA	47.0074	-117.3502
Sterling	AK	60.5401	-150.8053
Sterling	CO	40.6205	-103.1926
Sterling	GA	31.2622	-81.5531
Sterling	IL	41.7997	-89.6959
Sterling	KS	38.2093	-98.2065
Sterling	MI	44.0328	-84.0186
Sterling	NE	40.4612	-96.3775
Sterling	OH	40.9662	-81.8439
Sterling	OK	34.7494	-98.1725
Sterling	TX	31.8392	-100.9859
Sterling	UT	39.1933	-111.6904
Sterling	VA	39.0047	-77.4054
Sterling Heights	MI	42.5812	-83.0303
Sterling Ranch	CO	39.4932	-105.0475
Sterlington	LA	32.6889	-92.0603
Sterrett	AL	33.4422	-86.461
Stetsonville	WI	45.0771	-90.3143
Steuben	WI	43.1834	-90.8569
Steubenville	OH	40.3663	-80.6571
Stevens	AK	66.0237	-149.0803
Stevens	PA	40.2165	-76.1669
Stevens Creek	VA	36.7315	-80.9942
Stevens Point	WI	44.5253	-89.5504
Stevenson	AL	34.8768	-85.8144
Stevenson	WA	45.6947	-121.8964
Stevenson Ranch	CA	34.3877	-118.5844
Stevensville	MD	38.9744	-76.3185
Stevensville	MI	42.014	-86.5254
Stevensville	MT	46.5071	-114.0887
Stevinson	CA	37.3247	-120.8497
Steward	IL	41.8483	-89.02
Stewardson	IL	39.2638	-88.6301
Stewart	MN	44.7238	-94.4866
Stewart	MS	33.4519	-89.4375
Stewart	OH	39.308	-81.8975
Stewart Manor	NY	40.7201	-73.6854
Stewartstown	PA	39.7528	-76.5925
Stewartsville	IN	38.1811	-87.8367
Stewartsville	MO	39.7565	-94.499
Stewartsville	NJ	40.6889	-75.1022
Stewartsville	VA	37.2601	-79.7917
Stewartville	AL	33.0755	-86.2607
Stewartville	MN	43.8607	-92.4898
Stickleyville	VA	36.7133	-82.9122
Stickney	IL	41.817	-87.7737
Stickney	SD	43.5893	-98.4376
Stidham	OK	35.3686	-95.7008
Stigler	OK	35.2589	-95.1168
Stiles	PA	40.6663	-75.507
Stilesville	IN	39.6366	-86.633
Still Pond	MD	39.326	-76.0424
Stillman Valley	IL	42.1054	-89.179
Stillmore	GA	32.4416	-82.2145
Stillwater	MN	45.0586	-92.8304
Stillwater	NY	42.9465	-73.6393
Stillwater	OK	36.1315	-97.0745
Stillwater	PA	41.1526	-76.3757
Stillwell	IN	41.5549	-86.6023
Stilwell	OK	35.8147	-94.6316
Stinesville	IN	39.2999	-86.6499
Stinnett	TX	35.8231	-101.4436
Stinson Beach	CA	37.9025	-122.6501
Stirling	CA	39.905	-121.5373
Stirling	NJ	40.6804	-74.4889
Stites	ID	46.0925	-115.976
Stittville	NY	43.2251	-75.2885
Stock Island	FL	24.564	-81.7398
Stockbridge	GA	33.53	-84.2343
Stockbridge	MI	42.4487	-84.1758
Stockbridge	WI	44.0684	-88.3097
Stockdale	OH	38.9578	-82.8574
Stockdale	PA	40.0831	-79.8508
Stockdale	TX	29.236	-97.9639
Stockertown	PA	40.7549	-75.2629
Stockett	MT	47.3543	-111.1696
Stockham	NE	40.7164	-97.9434
Stockholm	SD	45.103	-96.7984
Stockholm	WI	44.491	-92.2721
Stockport	IA	40.8573	-91.8333
Stockport	OH	39.5489	-81.7944
Stockton	AL	31.0012	-87.8739
Stockton	CA	37.9772	-121.3089
Stockton	GA	30.9464	-83.0036
Stockton	IA	41.5908	-90.8564
Stockton	IL	42.3525	-90.002
Stockton	KS	39.4251	-99.2764
Stockton	MD	38.0654	-75.4084
Stockton	MN	44.0271	-91.7697
Stockton	MO	37.6969	-93.7959
Stockton	NJ	40.4059	-74.9706
Stockton	UT	40.4441	-112.3744
Stockton Bend	TX	32.4791	-97.7639
Stockton University	NJ	39.4847	-74.549
Stockville	NE	40.5336	-100.3844
Stockwell	IN	40.2872	-86.7744
Stoddard	WI	43.6625	-91.2129
Stokes	NC	35.7105	-77.2676
Stokesdale	NC	36.2281	-79.9774
Stollings	WV	37.8403	-81.9584
Stone	IA	42.1054	-91.3502
Stone Bluff	IN	40.1688	-87.2558
Stone Creek	OH	40.3988	-81.5553
Stone Harbor	NJ	39.0417	-74.7688
Stone Lake	WI	45.8389	-91.5521
Stone Mountain	GA	33.8042	-84.1714
Stone Park	IL	41.9032	-87.8807
Stone Ridge	NY	41.8467	-74.1545
Stone Ridge	VA	38.925	-77.5555
Stoneboro	PA	41.3304	-80.1181
Stonebridge	NJ	40.2955	-74.4686
Stonecrest	GA	33.6807	-84.1453
Stonefort	IL	37.6215	-88.7041
Stonega	VA	36.9522	-82.7899
Stonegate	CO	39.5338	-104.7998
Stoneham	MA	42.4742	-71.0977
Stoneridge	NM	35.3019	-108.1034
Stonerstown	PA	40.2157	-78.2571
Stones Landing	CA	40.6915	-120.7346
Stoneville	MS	33.4238	-90.9216
Stoneville	NC	36.4653	-79.9064
Stonewall	LA	32.2713	-93.8074
Stonewall	MS	32.135	-88.7974
Stonewall	NC	35.1388	-76.7415
Stonewall	OK	34.6498	-96.5268
Stonewall	TX	30.2536	-98.6609
Stonewall Gap	CO	37.1605	-105.0342
Stonewood	WV	39.2501	-80.3054
Stoney Point	OK	35.5647	-94.6762
Stonington	CT	41.3348	-71.8995
Stonington	IL	39.6385	-89.192
Stony Brook	NY	40.9078	-73.1275
Stony Brook University	NY	40.9098	-73.1217
Stony Creek	VA	36.948	-77.4001
Stony Creek Mills	PA	40.3493	-75.8641
Stony Point	MI	41.9467	-83.2706
Stony Point	NC	35.8678	-81.0441
Stony Point	NY	41.2294	-73.9976
Stony Prairie	OH	41.3487	-83.1443
Stony Ridge	OH	41.5075	-83.5093
Stony River	AK	61.792	-156.5905
Stonybrook	PA	39.9811	-76.6306
Stonyford	CA	39.3695	-122.5438
Storden	MN	44.0396	-95.3193
Storla	SD	43.8625	-98.3526
Storm Lake	IA	42.643	-95.1965
Stormstown	PA	40.7896	-78.0204
Storrs	CT	41.8089	-72.2516
Story	IA	42.1857	-93.5869
Story	WY	44.5731	-106.9142
Stotesbury	MO	37.9751	-94.565
Stotonic	AZ	33.1532	-111.817
Stotts	MO	37.1018	-93.9483
Stottville	NY	42.2937	-73.7608
Stouchsburg	PA	40.3807	-76.2314
Stoughton	WI	42.9238	-89.2225
Stout	IA	42.527	-92.7115
Stoutland	MO	37.8132	-92.517
Stoutsville	MO	39.5489	-91.8568
Stoutsville	OH	39.605	-82.8234
Stovall	NC	36.442	-78.5733
Stover	MO	38.4418	-92.9901
Stow	OH	41.1763	-81.4365
Stowe	PA	40.2509	-75.6819
Stowe	VT	44.4672	-72.6838
Stowell	TX	29.78	-94.3686
Stoy	IL	38.9968	-87.8336
Stoystown	PA	40.1032	-78.9546
Strabane	PA	40.2504	-80.1985
Strafford	MO	37.269	-93.118
Strandburg	SD	45.0441	-96.7604
Strandquist	MN	48.4894	-96.4479
Strang	NE	40.4149	-97.5871
Strang	OK	36.4123	-95.1347
Strasburg	CO	39.7207	-104.3182
Strasburg	IL	39.3497	-88.6218
Strasburg	MO	38.7599	-94.1648
Strasburg	ND	46.1335	-100.1608
Strasburg	OH	40.6006	-81.5294
Strasburg	PA	39.9845	-76.1862
Strasburg	VA	39.0034	-78.3495
Stratford	CA	36.1885	-119.8222
Stratford	IA	42.2696	-93.9274
Stratford	NJ	39.829	-75.0155
Stratford	OK	34.7953	-96.9605
Stratford	SD	45.3174	-98.3043
Stratford	TX	36.3376	-102.076
Stratford	WI	44.7976	-90.0706
Stratford Downtown	CT	41.1988	-73.1277
Strathcona	MN	48.5537	-96.167
Strathmere	NJ	39.1948	-74.6604
Strathmoor	KY	38.2208	-85.6779
Strathmoor Manor	KY	38.219	-85.6836
Strathmore	CA	36.1461	-119.0643
Strathmore	NJ	40.402	-74.2215
Stratmoor	CO	38.772	-104.7778
Strattanville	PA	41.2025	-79.3269
Stratton	CO	39.3029	-102.6035
Stratton	NE	40.1502	-101.2279
Stratton	OH	40.5254	-80.6314
Stratton Mountain	VT	43.1162	-72.9053
Straughn	IN	39.8084	-85.2908
Strausstown	PA	40.4918	-76.1842
Strawberry	AR	35.9665	-91.3211
Strawberry	AZ	34.3909	-111.5027
Strawberry	CA	37.8912	-122.5092
Strawberry Plains	TN	36.0643	-83.6452
Strawberry Point	IA	42.6805	-91.5348
Strawn	IL	40.6537	-88.4
Strawn	TX	32.5507	-98.4981
Strayhorn	MS	34.6159	-90.1526
Streamwood	IL	42.0206	-88.1778
Streator	IL	41.125	-88.8296
Streeter	ND	46.6576	-99.3568
Streetman	TX	31.8818	-96.3326
Streetsboro	OH	41.2396	-81.3459
Stringtown	OK	34.4696	-96.0555
Strodes Mills	PA	40.5444	-77.6775
Stroh	IN	41.5831	-85.1989
Stromsburg	NE	41.1164	-97.5906
Stronach	MI	44.2131	-86.2731
Strong	AR	33.1079	-92.3556
Strong	KS	38.3954	-96.5367
Strong	OK	35.6698	-99.6004
Strong	PA	40.7975	-76.4401
Stronghurst	IL	40.7462	-90.9094
Strongsville	OH	41.313	-81.8317
Stroud	OK	35.7689	-96.6501
Stroudsburg	PA	40.9832	-75.1943
Struble	IA	42.8944	-96.1945
Strum	WI	44.5532	-91.3886
Struthers	OH	41.0512	-80.5927
Stryker	MT	48.6729	-114.7678
Stryker	OH	41.5028	-84.4169
Strykersville	NY	42.7063	-78.4441
Stuart	FL	27.1953	-80.2441
Stuart	IA	41.5005	-94.3181
Stuart	NE	42.6008	-99.1405
Stuart	OK	34.9011	-96.0994
Stuart	VA	36.6404	-80.2686
Stuarts Draft	VA	38.0188	-79.0347
Stuckey	SC	33.7322	-79.5131
Study Butte	TX	29.3356	-103.5426
Sturbridge	MA	42.0971	-72.055
Sturgeon	MO	39.2347	-92.282
Sturgeon	PA	40.3835	-80.2152
Sturgeon Bay	WI	44.8227	-87.3698
Sturgeon Lake	MN	46.3903	-92.8221
Sturgis	KY	37.5462	-87.9874
Sturgis	MI	41.7991	-85.4184
Sturgis	MS	33.3452	-89.0458
Sturgis	SD	44.412	-103.5006
Sturtevant	WI	42.6989	-87.9016
Stuttgart	AR	34.4952	-91.5486
Stuttgart	KS	39.7995	-99.4547
Suamico	WI	44.6267	-88.033
Subiaco	AR	35.2974	-93.6394
Sublette	IL	41.643	-89.2289
Sublette	KS	37.4822	-100.8465
Sublimity	OR	44.8294	-122.7923
Succasunna	NJ	40.8545	-74.6574
Success	AR	36.4545	-90.7226
Sudan	TX	34.0664	-102.5242
Sudden Valley	WA	48.7231	-122.3441
Sudlersville	MD	39.1833	-75.8535
Sudley	VA	38.7868	-77.499
Suffern	NY	41.112	-74.1414
Suffield	OH	41.0147	-81.3378
Suffield Depot	CT	41.9852	-72.6393
Suffolk	VA	36.6972	-76.6348
Sugar	CO	38.2328	-103.6633
Sugar	ID	43.8758	-111.751
Sugar Bush Knolls	OH	41.2032	-81.351
Sugar Creek	MO	39.1395	-94.4085
Sugar Grove	IL	41.7686	-88.4489
Sugar Grove	OH	39.6304	-82.5448
Sugar Grove	PA	41.9837	-79.3396
Sugar Grove	VA	36.7608	-81.4012
Sugar Hill	GA	34.086	-84.034
Sugar Land	TX	29.5928	-95.6338
Sugar Mountain	NC	36.1264	-81.8647
Sugar Notch	PA	41.1939	-75.9314
Sugarcreek	OH	40.5077	-81.6406
Sugarcreek	PA	41.4402	-79.8288
Sugarland Run	VA	39.0326	-77.3666
Sugarloaf	CA	35.8269	-118.6354
Sugarloaf	CO	40.0189	-105.4077
Sugarloaf Saw Mill	CA	35.8343	-118.6165
Sugarmill Woods	FL	28.7403	-82.506
Sugartown	LA	30.8401	-93.0126
Sugden	OK	34.0825	-97.9788
Suissevale	NH	43.7225	-71.3635
Suisun	CA	38.2483	-122.0101
Suitland	MD	38.8486	-76.9225
Sula	MT	45.8462	-113.9575
Sulligent	AL	33.8912	-88.1266
Sullivan	IL	39.5952	-88.6089
Sullivan	IN	39.0973	-87.4073
Sullivan	MO	38.2129	-91.1636
Sullivan	OH	41.0211	-82.2147
Sullivan	TX	26.2752	-98.5644
Sullivan	WI	43.0123	-88.5953
Sullivan Gardens	TN	36.4877	-82.5911
Sullivan's Island	SC	32.7709	-79.8311
Sully	IA	41.578	-92.8468
Sully Square	VA	38.9219	-77.4264
Sulphur	LA	30.2298	-93.3563
Sulphur	OK	34.5021	-96.9852
Sulphur Rock	AR	35.7516	-91.5003
Sulphur Springs	AR	34.1715	-92.1321
Sulphur Springs	IN	39.9966	-85.4399
Sulphur Springs	OH	40.8722	-82.8764
Sulphur Springs	TX	33.1431	-95.6147
Sultan	WA	47.8711	-121.8041
Sultana	CA	36.5455	-119.3377
Sumas	WA	48.9955	-122.2685
Sumatra	FL	30.023	-84.9825
Sumava Resorts	IN	41.1655	-87.4381
Sumiton	AL	33.7493	-87.0469
Summer Set	MO	38.0875	-90.5761
Summer Shade	KY	36.8839	-85.7119
Summerdale	AL	30.4767	-87.6876
Summerfield	IL	38.5957	-89.7496
Summerfield	KS	39.9969	-96.3493
Summerfield	MD	38.9045	-76.8683
Summerfield	NC	36.1969	-79.8972
Summerfield	OH	39.7968	-81.3353
Summerfield	TX	34.7399	-102.5092
Summerhaven	AZ	32.4422	-110.775
Summerhill	PA	40.3762	-78.7619
Summerland	CA	34.4172	-119.5875
Summerlin South	NV	36.1242	-115.3324
Summers	AR	35.9872	-94.4829
Summerset	SD	44.1933	-103.3422
Summerside	OH	39.1187	-84.2861
Summersville	KY	37.3261	-85.5368
Summersville	MO	37.1785	-91.6577
Summersville	WV	38.287	-80.8415
Summerton	SC	33.6015	-80.3526
Summertown	GA	32.7452	-82.2769
Summertown	TN	35.4344	-87.3085
Summerville	GA	34.4788	-85.3491
Summerville	OR	45.4897	-118.0041
Summerville	PA	41.1164	-79.1883
Summerville	SC	33.0058	-80.1793
Summit	AR	36.2522	-92.6883
Summit	AZ	32.0621	-110.9486
Summit	IL	41.7885	-87.8139
Summit	MS	31.2808	-90.467
Summit	NJ	40.7156	-74.3647
Summit	OK	35.6696	-95.4207
Summit	OR	44.636	-123.5767
Summit	SC	33.9246	-81.4226
Summit	SD	45.3056	-97.0391
Summit	UT	37.8053	-112.9331
Summit	WA	47.1694	-122.3636
Summit	WI	43.0462	-88.4774
Summit Hill	PA	40.825	-75.8462
Summit Lake	WI	45.377	-89.199
Summit Park	UT	40.7423	-111.5872
Summit Station	PA	40.562	-76.2012
Summit View	WA	47.1363	-122.352
Summitview	WA	46.5983	-120.6564
Summitville	IN	40.336	-85.6435
Summitville	OH	40.6718	-80.8896
Sumner	GA	31.5103	-83.7368
Sumner	IA	42.8494	-92.0972
Sumner	IL	38.7154	-87.8667
Sumner	MO	39.6561	-93.2434
Sumner	MS	33.9693	-90.3693
Sumner	NE	40.949	-99.5081
Sumner	OK	36.3183	-97.1179
Sumner	WA	47.2272	-122.2363
Sumpter	OR	44.7435	-118.1975
Sumrall	MS	31.417	-89.5418
Sumter	SC	33.9408	-80.3955
Sun	AZ	33.6155	-112.2831
Sun	CA	34.5595	-117.9568
Sun	KS	37.3785	-98.9168
Sun	LA	30.6525	-89.9105
Sun City Center	FL	27.7144	-82.3558
Sun City West	AZ	33.6714	-112.3572
Sun Lakes	AZ	33.215	-111.87
Sun Prairie	MT	47.5346	-111.4884
Sun Prairie	WI	43.1826	-89.2378
Sun River	MT	47.5305	-111.724
Sun River Terrace	IL	41.1234	-87.7333
Sun Valley	AZ	34.9829	-110.032
Sun Valley	ID	43.6839	-114.3342
Sun Valley	NV	39.6103	-119.7771
Sun Valley	PA	40.9804	-75.4665
Sun Valley	TX	33.6706	-95.4287
Sun Valley Lake	IA	40.8492	-94.0675
Sunbright	TN	36.2427	-84.68
Sunbrook	PA	40.4339	-78.4324
Sunburg	MN	45.348	-95.2398
Sunburst	MT	48.874	-111.9012
Sunbury	NC	36.4469	-76.6127
Sunbury	OH	40.2494	-82.8802
Sunbury	PA	40.8615	-76.7867
Suncoast Estates	FL	26.7112	-81.8689
Suncook	NH	43.1356	-71.4509
Suncrest	WA	47.8285	-117.603
Sundance	NM	35.5105	-108.6397
Sundance	UT	40.3927	-111.5909
Sundance	WY	44.4048	-104.3662
Sunday Lake	WA	48.2283	-122.2705
Sundown	MO	36.5588	-92.6416
Sundown	TX	33.4575	-102.4908
Sunfield	MI	42.7612	-84.9951
Sunfish Lake	MN	44.8727	-93.087
Sunflower	MS	33.5443	-90.5373
Sunizona	AZ	31.8855	-109.6332
Sunland Estates	WA	47.0741	-120.0283
Sunland Park	NM	31.8236	-106.6003
Sunlit Hills	NM	35.5957	-105.921
Sunman	IN	39.2373	-85.0931
Sunny Isles Beach	FL	25.9388	-80.1235
Sunny Side	GA	33.3433	-84.2917
Sunny Slopes	CA	37.5694	-118.6758
Sunnybrook Colony	MT	48.1573	-110.727
Sunnyland	IL	41.572	-88.1449
Sunnyside	CA	36.7294	-119.6945
Sunnyside	GA	31.2395	-82.3418
Sunnyside	WA	46.3157	-120.0058
Sunnyside-Tahoe	CA	39.1483	-120.1709
Sunnyslope	WA	47.5048	-120.3532
Sunnyvale	CA	37.3858	-122.0263
Sunnyvale	TX	32.7998	-96.5585
Sunol	CA	37.5859	-121.8805
Sunol	NE	41.1541	-102.7627
Sunray	OK	34.4093	-97.9542
Sunray	TX	36.0184	-101.8245
Sunrise	AK	60.8701	-149.4678
Sunrise	FL	26.1716	-80.2616
Sunrise Beach	MO	38.1628	-92.782
Sunrise Beach	TX	30.586	-98.4188
Sunrise Lake	PA	41.3132	-74.9631
Sunrise Manor	NV	36.1783	-115.0487
Sunrise Shores	TX	32.1792	-95.5075
Sunriver	OR	43.8821	-121.435
Sunset	AR	35.224	-90.2056
Sunset	FL	25.7061	-80.3524
Sunset	GA	32.8918	-84.4097
Sunset	LA	30.4059	-92.0624
Sunset	TX	33.4468	-97.7673
Sunset	UT	41.1381	-112.0284
Sunset Acres	TX	27.7942	-99.4566
Sunset Bay	NY	42.5614	-79.1297
Sunset Beach	NC	33.8948	-78.505
Sunset Colony	SD	45.8095	-97.8852
Sunset Hills	MO	38.5312	-90.4093
Sunset Lake	NJ	39.4525	-75.235
Sunset Valley	TX	30.2258	-97.8158
Sunshine	CO	40.0637	-105.3696
Sunshine	NM	32.1344	-107.7838
Sunsites	AZ	31.9417	-109.8408
Sunwest	AZ	33.651	-113.4091
Supai	AZ	36.2299	-112.6926
Superior	AZ	33.2716	-111.1242
Superior	CO	39.9312	-105.1591
Superior	IA	43.4336	-94.9466
Superior	MT	47.1951	-114.9014
Superior	NE	40.0217	-98.0618
Superior	WI	46.6921	-92.0804
Superior	WY	41.7595	-108.9642
Supreme	LA	29.8619	-90.9927
Suquamish	WA	47.7259	-122.5883
Surf	NC	34.4373	-77.5349
Surf	NJ	39.6643	-74.1716
Surfside	FL	25.8788	-80.125
Surfside Beach	SC	33.6097	-78.9775
Surfside Beach	TX	28.9531	-95.2838
Surgoinsville	TN	36.4724	-82.8609
Suring	WI	45.0007	-88.3693
Surprise	AZ	33.6708	-112.4525
Surprise	NE	41.1044	-97.309
Surprise Creek Colony	MT	47.1705	-110.3396
Surrency	GA	31.7219	-82.1978
Surrey	ND	48.243	-101.1283
Surry	VA	37.1371	-76.8333
Susan Moore	AL	34.092	-86.4342
Susank	KS	38.6407	-98.7745
Susanville	CA	40.4337	-120.6283
Susitna	AK	61.5403	-150.5879
Susitna North	AK	62.1476	-149.7485
Susquehanna Depot	PA	41.9409	-75.6082
Susquehanna Trails	PA	39.7584	-76.3684
Sussex	NJ	41.2088	-74.6082
Sussex	VA	36.9174	-77.2719
Sussex	WI	43.1349	-88.226
Sutcliffe	NV	39.9461	-119.6305
Sutersville	PA	40.2345	-79.8015
Sutherland	IA	42.9729	-95.4952
Sutherland	NE	41.1601	-101.1227
Sutherland	UT	39.3896	-112.6399
Sutherlin	OR	43.3862	-123.3227
Sutter	CA	39.1556	-121.7493
Sutter Creek	CA	38.3924	-120.799
Sutton	ND	47.4038	-98.441
Sutton	NE	40.6073	-97.859
Sutton	VT	44.6301	-72.0315
Sutton	WV	38.6678	-80.7135
Sutton-Alpine	AK	61.7414	-148.8742
Suttons Bay	MI	44.9796	-85.6507
Suwanee	GA	34.0511	-84.0659
Suárez	PR	18.4318	-65.8524
Svensen	OR	46.1564	-123.6554
Swainsboro	GA	32.5856	-82.3348
Swaledale	IA	42.9765	-93.3155
Swall Meadows	CA	37.5061	-118.6427
Swampscott	MA	42.4681	-70.8913
Swan	IA	41.4676	-93.3095
Swan Lake	MT	47.9361	-113.7997
Swan Lake	NY	41.7608	-74.7834
Swan Quarter	NC	35.413	-76.3197
Swan Valley	ID	43.4426	-111.3245
Swannanoa	NC	35.6008	-82.3872
Swansboro	NC	34.6936	-77.1343
Swansea	IL	38.5518	-89.9875
Swansea	SC	33.74	-81.1045
Swanton	MD	39.4599	-79.2327
Swanton	NE	40.3796	-97.0798
Swanton	OH	41.5849	-83.8852
Swanton	VT	44.9245	-73.1194
Swanville	MN	45.9162	-94.6388
Swarthmore	PA	39.9023	-75.3487
Swartz	LA	32.5809	-91.9869
Swartz Creek	MI	42.9642	-83.8162
Swartzville	PA	40.2289	-76.0795
Swayzee	IN	40.5066	-85.8243
Swea	IA	43.3835	-94.3103
Swede Heaven	WA	48.2807	-121.7099
Swedeland	PA	40.0873	-75.3334
Sweden Valley	PA	41.7595	-77.9538
Swedesboro	NJ	39.7459	-75.3109
Swedesburg	IA	41.106	-91.5532
Swedesburg	PA	40.102	-75.3323
Swedona	IL	41.2801	-90.4434
Sweeny	TX	29.0464	-95.6985
Sweet Grass	MT	48.9928	-111.9668
Sweet Home	AR	34.6674	-92.2463
Sweet Home	OR	44.404	-122.7015
Sweet Springs	MO	38.9643	-93.4165
Sweet Water	AL	32.1046	-87.8619
Sweet Water	AZ	33.12	-111.8379
Sweetser	IN	40.5688	-85.7654
Sweetwater	FL	25.7844	-80.3871
Sweetwater	ID	46.3676	-116.7975
Sweetwater	NJ	39.6134	-74.6508
Sweetwater	OK	35.415	-99.9203
Sweetwater	TN	35.6026	-84.4734
Sweetwater	TX	32.4694	-100.4087
Swepsonville	NC	36.0288	-79.3561
Swift Bird	SD	45.0601	-100.3545
Swift Trail Junction	AZ	32.7272	-109.7181
Swifton	AR	35.8244	-91.1294
Swink	CO	38.0141	-103.6282
Swink	OK	34.0173	-95.2018
Swisher	IA	41.8446	-91.6946
Swissvale	PA	40.4203	-79.886
Switz	IN	39.0349	-87.054
Switzer	WV	37.7868	-81.9844
Swoyersville	PA	41.2977	-75.8799
Sycamore	GA	31.6717	-83.6355
Sycamore	IL	41.9967	-88.6776
Sycamore	KS	37.3186	-95.7155
Sycamore	KY	38.2468	-85.5612
Sycamore	OH	40.9517	-83.171
Sycamore	OK	36.399	-94.715
Sycamore	SC	33.0349	-81.2225
Sycamore Hills	MO	38.7012	-90.349
Sykeston	ND	47.4661	-99.3993
Sykesville	MD	39.3721	-76.9717
Sykesville	PA	41.0447	-78.8112
Sylacauga	AL	33.1887	-86.2748
Sylva	NC	35.3754	-83.2185
Sylvan Beach	NY	43.2067	-75.7214
Sylvan Grove	KS	39.0123	-98.3944
Sylvan Hills	PA	40.4487	-78.3839
Sylvan Lake	MI	42.6168	-83.3335
Sylvan Springs	AL	33.5302	-87.0312
Sylvania	AL	34.562	-85.8047
Sylvania	GA	32.7472	-81.6407
Sylvania	OH	41.7104	-83.7102
Sylvania	PA	41.8012	-76.8658
Sylvanite	MT	48.7063	-115.874
Sylvarena	MS	32.0144	-89.3818
Sylvester	GA	31.5297	-83.8346
Sylvester	TX	32.7229	-100.2499
Sylvester	WV	38.008	-81.5617
Sylvia	KS	37.9589	-98.4087
Symerton	IL	41.3256	-88.0531
Symonds	MS	33.8339	-90.8895
Symsonia	KY	36.9185	-88.5255
Syosset	NY	40.8157	-73.502
Syracuse	IN	41.4219	-85.7498
Syracuse	KS	37.9536	-101.7968
Syracuse	MO	38.6696	-92.8763
Syracuse	NE	40.6635	-96.1827
Syracuse	NY	43.041	-76.1436
Syracuse	OH	39.0012	-81.9707
Syracuse	UT	41.0858	-112.0687
Tab	IN	40.4149	-87.4772
Tabernash	CO	39.9788	-105.844
Tabiona	UT	40.3542	-110.7096
Table Grove	IL	40.365	-90.4252
Table Rock	NE	40.1783	-96.0887
Table Rock	PA	39.9121	-77.2165
Table Rock	WY	41.622	-108.404
Tabor	IA	40.8949	-95.6736
Tabor	NC	34.1545	-78.8732
Tabor	SD	42.9477	-97.6594
Tacna	AZ	32.7004	-113.9618
Tacoma	VA	36.9352	-82.5306
Tacoma	WA	47.2522	-122.4598
Taconic Shores	NY	42.1161	-73.5552
Taconite	MN	47.318	-93.3829
Taft	CA	35.1267	-119.4242
Taft	FL	28.4283	-81.3677
Taft	LA	29.9851	-90.4524
Taft	OK	35.7603	-95.546
Taft	TN	35.0261	-86.7177
Taft	TX	27.98	-97.3928
Taft Heights	CA	35.1337	-119.4711
Taft Mosswood	CA	37.912	-121.2822
Taft Southwest	TX	27.9712	-97.4054
Tagg Flats	OK	36.3387	-94.9036
Tahlequah	OK	35.9105	-94.9777
Tahoe Vista	CA	39.2468	-120.0586
Tahoka	TX	33.1638	-101.7951
Taholah	WA	47.326	-124.2729
Tahoma	CA	39.0582	-120.1421
Tainter Lake	WI	44.9891	-91.8482
Tajique	NM	34.76	-106.301
Takilma	OR	42.0408	-123.6223
Takoma Park	MD	38.9803	-77.0023
Takotna	AK	62.9827	-156.0838
Talahi Island	GA	32.033	-80.976
Talala	OK	36.5295	-95.7011
Talbotton	GA	32.6772	-84.5406
Talco	TX	33.3629	-95.1023
Talent	OR	42.2405	-122.7812
Talihina	OK	34.7528	-95.0436
Talkeetna	AK	62.3095	-149.9239
Talking Rock	GA	34.5292	-84.492
Tall Timber	CO	40.0151	-105.3498
Tall Timbers	MD	38.1698	-76.5393
Tallaboa	PR	17.9935	-66.7067
Tallaboa Alta	PR	18.0501	-66.7024
Talladega	AL	33.4318	-86.0995
Talladega Springs	AL	33.1205	-86.4378
Tallahassee	FL	30.4535	-84.2523
Tallapoosa	GA	33.7367	-85.2874
Tallapoosa	MO	36.5061	-89.817
Tallassee	AL	32.5327	-85.892
Tallmadge	OH	41.1061	-81.4248
Tallula	IL	39.9457	-89.9366
Tallulah	LA	32.4067	-91.1917
Tallulah Falls	GA	34.7258	-83.3875
Talma	IN	41.1524	-86.1379
Talmage	CA	39.1312	-123.1638
Talmage	KS	39.0269	-97.2597
Talmage	NE	40.5316	-96.0238
Talmo	GA	34.1794	-83.7174
Taloga	OK	36.0402	-98.964
Talpa	NM	36.3401	-105.5922
Talty	TX	32.6944	-96.4008
Tama	IA	41.9651	-92.5738
Tamaha	OK	35.3982	-95.0142
Tamalpais-Homestead Valley	CA	37.8791	-122.5379
Tamaqua	PA	40.8041	-75.9266
Tamarac	FL	26.2033	-80.256
Tamarack	MN	46.653	-93.125
Tamaroa	IL	38.1363	-89.2293
Tamassee	SC	34.8798	-83.014
Tamiami	FL	25.7563	-80.4026
Tamms	IL	37.2415	-89.2713
Tamora	NE	40.8944	-97.2293
Tampa	FL	27.9663	-82.4776
Tampa	KS	38.5481	-97.1542
Tampico	IL	41.6308	-89.7851
Tampico	WA	46.5322	-120.8749
Tanacross	AK	63.3287	-143.4866
Tanaina	AK	61.6572	-149.4277
Tanana	AK	65.184	-152.0551
Tancred	CA	38.7619	-122.1547
Taneytown	MD	39.6575	-77.169
Taneyville	MO	36.7377	-93.0354
Tangelo Park	FL	28.456	-81.4464
Tangent	OR	44.5476	-123.1108
Tangerine	FL	28.7602	-81.638
Tangier	VA	37.8234	-75.9928
Tangipahoa	LA	30.8758	-90.5138
Tanglewilde	WA	47.0513	-122.7822
Tannersville	NY	42.1939	-74.1344
Tano Road	NM	35.7374	-105.9819
Tanque Verde	AZ	32.2688	-110.7437
Tanquecitos South Acres	TX	27.4898	-99.3797
Tanquecitos South Acres II	TX	27.487	-99.3882
Taopi	MN	43.5575	-92.6404
Taos	MO	38.5001	-92.0921
Taos	NM	36.3871	-105.5804
Taos Pueblo	NM	36.4657	-105.5634
Taos Ski Valley	NM	36.59	-105.4369
Tappahannock	VA	37.9124	-76.866
Tappan	NY	41.0255	-73.9514
Tappen	ND	46.8716	-99.6271
Tar Heel	NC	34.7339	-78.7909
Tara Hills	CA	37.9938	-122.3188
Tarboro	NC	35.9052	-77.5572
Tarentum	PA	40.6045	-79.76
Tariffville	CT	41.9076	-72.7682
Tarina	CA	35.3807	-118.8171
Tarkio	MO	40.443	-95.3835
Tarlton	OH	39.5543	-82.7781
Tarnov	NE	41.6148	-97.5025
Tarpey	CA	36.794	-119.7012
Tarpon Springs	FL	28.1491	-82.7794
Tarrant	AL	33.5929	-86.7663
Tarrants	MO	39.3576	-91.1837
Tarrytown	GA	32.319	-82.5599
Tarrytown	NY	41.0652	-73.8663
Tarsney Lakes	MO	38.9508	-94.2053
Tashua	CT	41.275	-73.2544
Tasley	VA	37.7124	-75.697
Taswell	IN	38.3356	-86.5597
Tat Momoli	AZ	32.6012	-111.8861
Tatamy	PA	40.7407	-75.2561
Tate	GA	34.9764	-83.5515
Tatitlek	AK	60.8944	-146.6686
Tatum	NM	33.2554	-103.3108
Tatum	SC	34.6438	-79.5867
Tatum	TX	32.3159	-94.5189
Tatums	OK	34.4776	-97.4646
Taunton	MA	41.9033	-71.095
Taunton	MN	44.5942	-96.0629
Tavares	FL	28.7659	-81.7564
Tavernier	FL	25.0264	-80.4997
Tavistock	NJ	39.8763	-75.0298
Tawas	MI	44.2672	-83.523
Taycheedah	WI	43.8125	-88.3886
Taylor	AL	31.1688	-85.4758
Taylor	AR	33.0998	-93.4618
Taylor	AZ	34.4427	-110.0985
Taylor	MI	42.2253	-83.2677
Taylor	MS	34.2697	-89.5837
Taylor	ND	46.9022	-102.4229
Taylor	NE	41.7696	-99.3814
Taylor	PA	41.3958	-75.7147
Taylor	TX	30.572	-97.4304
Taylor	WI	44.3217	-91.1205
Taylor	WY	42.0692	-110.9863
Taylor Corners	CT	41.4464	-73.5287
Taylor Creek	FL	27.2139	-80.7913
Taylor Creek	OH	39.2293	-84.6781
Taylor Ferry	OK	35.9345	-95.3054
Taylor Lake	TX	29.5748	-95.0553
Taylor Landing	TX	29.8664	-94.1292
Taylor Mill	KY	39.0088	-84.4995
Taylor Ridge	IL	41.3892	-90.6705
Taylor Springs	IL	39.1319	-89.495
Taylors	SC	34.9143	-82.3139
Taylors Falls	MN	45.4056	-92.6736
Taylors Island	MD	38.4711	-76.316
Taylorstown	PA	40.1568	-80.3866
Taylorsville	CA	40.0587	-120.8387
Taylorsville	GA	34.0851	-84.9856
Taylorsville	IN	39.2965	-85.9503
Taylorsville	KY	38.0323	-85.3495
Taylorsville	MS	31.8322	-89.434
Taylorsville	NC	35.9168	-81.176
Taylorsville	UT	40.6569	-111.9493
Taylortown	NC	35.2146	-79.4917
Taylorville	IL	39.5627	-89.3083
Tazewell	GA	32.375	-84.438
Tazewell	TN	36.4625	-83.567
Tazewell	VA	37.1289	-81.5066
Tazlina	AK	62.0503	-145.443
Tchula	MS	33.1832	-90.2228
Tea	SD	43.4556	-96.824
Teachey	NC	34.7708	-78.006
Teague	TX	31.6295	-96.2808
Teasdale	UT	38.2851	-111.4724
Teaticket	MA	41.5626	-70.5873
Teays Valley	WV	38.4473	-81.9244
Tebbetts	MO	38.6177	-91.956
Tecolote	NM	35.4604	-105.2842
Tecolotito	NM	35.2307	-105.163
Tecopa	CA	35.8206	-116.2051
Tecumseh	IN	39.5699	-87.4258
Tecumseh	KS	39.035	-95.5797
Tecumseh	MI	42.0061	-83.9445
Tecumseh	NE	40.3718	-96.1887
Tecumseh	OK	35.2643	-96.9334
Tedrow	OH	41.6029	-84.2043
Teec Nos Pos	AZ	36.9333	-109.0641
Teegarden	IN	41.4648	-86.3783
Tees Toh	AZ	35.486	-110.4056
Tega Cay	SC	35.0393	-81.0106
Tehachapi	CA	35.143	-118.446
Tehaleh	WA	47.1161	-122.1789
Tehama	CA	40.0218	-122.1269
Tehuacana	TX	31.7432	-96.5402
Tekamah	NE	41.7778	-96.2245
Tekoa	WA	47.2247	-117.0731
Tekonsha	MI	42.0974	-84.9919
Telford	PA	40.3256	-75.3273
Telford	TN	36.2534	-82.5478
Tell	IN	37.953	-86.7593
Teller	AK	65.2524	-166.3521
Tellico	TN	35.6979	-84.2636
Tellico Plains	TN	35.3665	-84.2981
Telluride	CO	37.9402	-107.8182
Temecula	CA	33.4931	-117.1317
Temelec	CA	38.2578	-122.4982
Temescal Valley	CA	33.758	-117.4672
Tempe	AZ	33.3884	-111.9318
Temperance	MI	41.7675	-83.5717
Temperanceville	VA	37.9073	-75.5579
Temple	CA	34.1022	-118.058
Temple	GA	33.7332	-85.0273
Temple	OK	34.2721	-98.2346
Temple	PA	40.4081	-75.9229
Temple	TX	31.1034	-97.3911
Temple Hills	MD	38.8105	-76.9495
Temple Terrace	FL	28.043	-82.3759
Templeton	CA	35.556	-120.7182
Templeton	IA	41.9181	-94.9407
Templeton	IN	40.5133	-87.2074
Templeton	PA	40.918	-79.4601
Templeton	VA	37.081	-77.3563
Templeville	MD	39.1364	-75.7668
Ten Broeck	KY	38.2977	-85.578
Ten Mile Creek	MD	39.2294	-77.2982
Ten Mile Run	NJ	40.4229	-74.5871
Ten Sleep	WY	44.035	-107.4483
Tenafly	NJ	40.9183	-73.9505
Tenaha	TX	31.9437	-94.2457
Tenakee Springs	AK	57.7901	-135.1354
Tenino	WA	46.8538	-122.8605
Tenkiller	OK	35.8025	-94.8523
Tennant	CA	41.5789	-121.9175
Tennant	IA	41.5941	-95.445
Tennessee	IL	40.4114	-90.8362
Tennessee Ridge	TN	36.3181	-87.7679
Tennille	GA	32.9366	-82.8132
Tennyson	IN	38.0817	-87.1188
Tennyson	WI	42.6906	-90.6867
Tensed	ID	47.1596	-116.9238
Tenstrike	MN	47.6594	-94.6839
Tequesta	FL	26.9649	-80.1132
Teresita	OK	36.123	-94.9804
Terlingua	TX	29.2871	-103.5834
Terlton	OK	36.1876	-96.4918
Terminous	CA	38.1153	-121.4896
Terra Alta	WV	39.4443	-79.5436
Terra Bella	CA	35.96	-119.0385
Terrace Heights	WA	46.6001	-120.436
Terrace Park	OH	39.1586	-84.3122
Terral	OK	33.8966	-97.9382
Terramuggus	CT	41.6336	-72.4718
Terre Haute	IN	39.4642	-87.376
Terre Hill	PA	40.1605	-76.0496
Terre du Lac	MO	37.9043	-90.6184
Terrebonne	OR	44.3533	-121.1808
Terrell	TX	32.7353	-96.2864
Terrell Hills	TX	29.4771	-98.4472
Terril	IA	43.3058	-94.9689
Terry	MS	32.1061	-90.2926
Terry	MT	46.7922	-105.3125
Terrytown	LA	29.9025	-90.0281
Terrytown	NE	41.8471	-103.6706
Terryville	CT	41.6778	-73.0079
Terryville	NY	40.9093	-73.0487
Tescott	KS	39.013	-97.8783
Tesuque	NM	35.7486	-105.9209
Tesuque Pueblo	NM	35.809	-105.9752
Teterboro	NJ	40.8546	-74.0596
Tetherow	OR	44.0389	-121.3665
Tetlin	AK	63.1819	-142.5044
Teton	ID	43.8878	-111.6723
Teton	WY	43.5907	-110.842
Tetonia	ID	43.8146	-111.1587
Teutopolis	IL	39.132	-88.4796
Teviston	CA	35.9289	-119.2783
Texanna	OK	35.3579	-95.5118
Texarkana	AR	33.4363	-93.9871
Texarkana	TX	33.4511	-94.0901
Texas	TX	29.4337	-94.8927
Texhoma	OK	36.5054	-101.7874
Texhoma	TX	36.4937	-101.7938
Texico	NM	34.3892	-103.0507
Texline	TX	36.3765	-103.0189
Texola	OK	35.2225	-99.993
Thackerville	OK	33.7875	-97.1392
Tharptown (Uniontown)	PA	40.8034	-76.5712
Thatcher	AZ	32.8127	-109.7665
Thatcher	UT	41.6815	-112.32
Thawville	IL	40.6731	-88.1137
Thaxton	MS	34.3029	-89.1717
Thayer	IA	41.0287	-94.0499
Thayer	IL	39.5404	-89.758
Thayer	IN	41.174	-87.3295
Thayer	KS	37.489	-95.4767
Thayer	MO	36.5224	-91.5408
Thayer	NE	40.9703	-97.4967
Thayne	WY	42.9197	-110.9955
The	OK	35.5703	-97.5575
The Acreage	FL	26.7742	-80.2769
The Cliffs Valley	SC	35.1395	-82.436
The College of New Jersey	NJ	40.2684	-74.7779
The Colony	TX	33.0896	-96.9034
The Crossings	FL	25.6706	-80.4008
The Dalles	OR	45.5984	-121.1524
The Escape	PA	41.3679	-75.3064
The Galena Territory	IL	42.3937	-90.325
The Hammocks	FL	25.6704	-80.4489
The Hideout	PA	41.4355	-75.3499
The Highlands	KS	38.1659	-97.9496
The Hills	NJ	40.6538	-74.621
The Hills	TX	30.3465	-97.9865
The Homesteads	TX	32.4755	-97.1662
The Lakes	MN	44.1049	-95.6702
The Meadows	FL	27.3629	-82.4745
The Pinehills	MA	41.8958	-70.5949
The Pinery	CO	39.4484	-104.7495
The Plains	OH	39.3652	-82.1336
The Plains	VA	38.8622	-77.7742
The Ponds	NJ	40.3068	-74.4532
The Ranch	MN	47.3198	-95.6952
The Rock	GA	32.9607	-84.2392
The Silos	MT	46.3985	-111.5866
The University of Virginia's College at Wise	VA	36.9724	-82.5574
The Village of Indian Hill	OH	39.1886	-84.336
The Villages	FL	28.8989	-81.9937
The Woodlands	TX	30.1726	-95.5098
Theba	AZ	32.9182	-112.8898
Thebes	IL	37.2124	-89.4507
Thedford	NE	41.9792	-100.5747
Thendara	NY	43.7038	-74.9969
Theodore	AL	30.5387	-88.1876
Theodosia	MO	36.5799	-92.6646
Theresa	NY	44.2155	-75.7959
Theresa	WI	43.5168	-88.4538
Thermal	CA	33.6262	-116.1308
Thermalito	CA	39.5089	-121.6011
Thermopolis	WY	43.6476	-108.2145
Thibodaux	LA	29.7949	-90.8146
Thief River Falls	MN	48.1112	-96.1776
Thiells	NY	41.2044	-74.0127
Thiensville	WI	43.2354	-87.9768
Third Lake	IL	42.3698	-88.0091
Thomas	OK	35.7452	-98.7451
Thomas	WV	39.1449	-79.4954
Thomasboro	IL	40.2439	-88.1877
Thomaston	AL	32.2683	-87.6237
Thomaston	CT	41.6768	-73.083
Thomaston	GA	32.8917	-84.3267
Thomaston	ME	44.0819	-69.1795
Thomaston	NY	40.7875	-73.7152
Thomasville	AL	31.915	-87.7372
Thomasville	GA	30.8394	-83.9788
Thomasville	MO	36.7907	-91.5339
Thomasville	NC	35.8813	-80.0815
Thompson	IA	43.3699	-93.7747
Thompson	ND	47.7746	-97.1044
Thompson	PA	41.8637	-75.5141
Thompson Falls	MT	47.5994	-115.3426
Thompson Springs	UT	38.9636	-109.7037
Thompson's Station	TN	35.8126	-86.9101
Thompsons	TX	29.4818	-95.6369
Thompsontown	PA	40.5658	-77.2361
Thompsonville	CT	41.9921	-72.5965
Thompsonville	IL	37.9113	-88.765
Thompsonville	MI	44.52	-85.938
Thompsonville	PA	40.2736	-80.1133
Thompsonville	TX	27.26	-98.7847
Thomson	GA	33.4693	-82.4951
Thomson	IL	41.9747	-90.1122
Thonotosassa	FL	28.0466	-82.2965
Thor	IA	42.6881	-94.0496
Thoreau	NM	35.4235	-108.2001
Thornburg	IA	41.4558	-92.3323
Thornburg	PA	40.4346	-80.0841
Thorndale	PA	40.001	-75.7517
Thorndale	TX	30.614	-97.2065
Thorne Bay	AK	55.667	-132.5357
Thornhill	KY	38.2877	-85.625
Thornport	OH	39.9212	-82.4276
Thornton	AR	33.7749	-92.4877
Thornton	CA	38.2297	-121.4261
Thornton	CO	39.9204	-104.9414
Thornton	IA	42.9442	-93.387
Thornton	IL	41.5741	-87.6193
Thornton	TX	31.41	-96.5736
Thornton	WI	44.7985	-88.6912
Thorntonville	TX	31.5789	-102.9221
Thorntown	IN	40.1292	-86.61
Thornville	OH	39.8946	-82.4202
Thornwood	NY	41.1184	-73.7795
Thorofare	NJ	39.8547	-75.1987
Thorp	WA	47.0655	-120.6708
Thorp	WI	44.958	-90.8022
Thorsby	AL	32.9169	-86.7203
Thousand Island Park	NY	44.2863	-76.0255
Thousand Oaks	CA	34.1933	-118.8742
Thousand Palms	CA	33.815	-116.3545
Thrall	TX	30.5882	-97.2977
Three Bridges	NJ	40.5206	-74.8002
Three Creeks	MO	38.573	-90.9927
Three Forks	MT	45.8896	-111.5527
Three Lakes	FL	25.6426	-80.3996
Three Lakes	MI	46.5342	-88.1839
Three Lakes	WA	47.9554	-121.9785
Three Lakes	WI	45.8045	-89.1691
Three Mile Bay	NY	44.0849	-76.1975
Three Oaks	FL	26.4731	-81.7969
Three Oaks	MI	41.7985	-86.6139
Three Points	AZ	32.0593	-111.2866
Three Rivers	CA	36.44	-118.8803
Three Rivers	MI	41.9454	-85.6295
Three Rivers	OR	43.8366	-121.4646
Three Rivers	TX	28.4669	-98.1779
Three Rocks	CA	36.5051	-120.3935
Three Springs	PA	40.197	-77.9819
Three Way	TN	35.772	-88.8572
Throckmorton	TX	33.1821	-99.1798
Throop	PA	41.4382	-75.5927
Thruston	KY	37.793	-87.0206
Thunder Mountain	NM	35.1017	-106.2236
Thunderbird Bay	TX	31.9096	-99.0208
Thunderbird Colony	SD	45.1911	-99.2623
Thunderbolt	GA	32.0357	-81.0492
Thurman	IA	40.8201	-95.7488
Thurmond	WV	37.9633	-81.0809
Thurmont	MD	39.62	-77.4077
Thurston	NE	42.1747	-96.7016
Thurston	OH	39.8417	-82.5484
Thynedale	VA	36.8182	-78.4775
Tiawah	OK	36.2483	-95.5362
Tibbie	AL	31.3705	-88.2439
Tibes	PR	18.0886	-66.6333
Tiburon	CA	37.8868	-122.4626
Tiburones	PR	18.4381	-66.5807
Tice	FL	26.6751	-81.8173
Tichigan	WI	42.8087	-88.2152
Tickfaw	LA	30.5769	-90.4871
Ticonderoga	NY	43.8423	-73.423
Tidioute	PA	41.6861	-79.392
Tidmore Bend	AL	34.0332	-85.9264
Tierra Amarilla	NM	36.7059	-106.5651
Tierra Bonita	TX	26.2727	-97.8276
Tierra Dorada	TX	26.4007	-98.9213
Tierra Grande	TX	27.7037	-97.5718
Tierra Verde	FL	27.662	-82.7243
Tierra Verde	TX	27.7616	-97.7174
Tierras Nuevas Poniente	PR	18.4636	-66.4885
Tieton	WA	46.7026	-120.7558
Tiffin	IA	41.705	-91.6544
Tiffin	OH	41.1149	-83.1805
Tifton	GA	31.4621	-83.5205
Tigard	OR	45.4229	-122.7844
Tiger	GA	34.8461	-83.4326
Tiger Point	FL	30.3801	-87.0524
Tigerton	WI	44.7416	-89.0459
Tigerville	SC	35.0651	-82.3699
Tightwad	MO	38.3058	-93.5423
Tignall	GA	33.867	-82.7421
Tijeras	NM	35.0862	-106.3776
Tiki Gardens	HI	19.5287	-155.0031
Tiki Island	TX	29.2973	-94.9149
Tilden	IL	38.212	-89.6837
Tilden	NE	42.0435	-97.8318
Tilden	TX	28.4599	-98.5487
Tildenville	FL	28.5414	-81.6064
Tilghman Island	MD	38.7032	-76.3363
Tilghmanton	MD	39.5286	-77.7437
Tillamook	OR	45.4561	-123.8331
Tillar	AR	33.711	-91.4518
Tillatoba	MS	33.9851	-89.8961
Tilleda	WI	44.8155	-88.9126
Tillmans Corner	AL	30.5815	-88.2128
Tillson	NY	41.8308	-74.0724
Tilton	IL	40.095	-87.6421
Tilton Northfield	NH	43.4445	-71.5926
Tiltonsville	OH	40.1724	-80.6976
Timber Cove	CA	38.5411	-123.2588
Timber Hills	PA	40.2435	-76.4849
Timber Lake	SD	45.4294	-101.0714
Timber Lakes	UT	40.475	-111.2558
Timber Pines	FL	28.4692	-82.6024
Timbercreek Canyon	TX	35.0534	-101.8184
Timberlake	NM	35.2012	-108.4843
Timberlake	OH	41.6655	-81.4428
Timberlake	VA	37.3172	-79.2469
Timberlane	IL	42.3357	-88.8661
Timberlane	LA	29.877	-90.0292
Timberline-Fernwood	AZ	35.3168	-111.5507
Timberon	NM	32.6363	-105.6952
Timberville	VA	38.6327	-78.7737
Timberwood Park	TX	29.7007	-98.4832
Timblin	PA	40.969	-79.1984
Timken	KS	38.4732	-99.178
Timmonsville	SC	34.1334	-79.9408
Timnath	CO	40.5332	-104.9645
Timonium	MD	39.4457	-76.6008
Timpson	TX	31.9069	-94.3971
Tina	MO	39.5379	-93.4413
Tindall	MO	40.1609	-93.6097
Tingley	IA	40.8528	-94.1957
Tinley Park	IL	41.5686	-87.8042
Tinsman	AR	33.6292	-92.3533
Tintah	MN	46.0108	-96.3201
Tinton Falls	NJ	40.2663	-74.0961
Tioga	ND	48.3946	-102.9435
Tioga	PA	41.9078	-77.1352
Tioga	TX	33.4721	-96.9157
Tioga	WV	38.422	-80.6549
Tioga Terrace	NY	42.0507	-76.1197
Tionesta	PA	41.4979	-79.4494
Tipp	OH	39.9645	-84.1864
Tippecanoe	IN	41.211	-86.1149
Tippecanoe	OH	40.2738	-81.2811
Tipton	CA	36.0572	-119.3135
Tipton	IA	41.7701	-91.1283
Tipton	IN	40.2825	-86.0432
Tipton	KS	39.3395	-98.4709
Tipton	MO	38.6551	-92.7813
Tipton	OK	34.4994	-99.1363
Tipton	PA	40.6374	-78.2948
Tiptonville	TN	36.3761	-89.4753
Tira	TX	33.3291	-95.5361
Tiro	OH	40.9062	-82.769
Tishomingo	MS	34.6383	-88.2291
Tishomingo	OK	34.239	-96.6824
Tiskilwa	IL	41.2924	-89.5066
Titanic	OK	35.8907	-94.7406
Titonka	IA	43.2372	-94.0414
Titusville	FL	28.5734	-80.8194
Titusville	NJ	40.3089	-74.8749
Titusville	NY	41.6658	-73.8675
Titusville	PA	41.6272	-79.6698
Tiverton	RI	41.654	-71.2004
Tivoli	NY	42.0545	-73.9172
Tivoli	TX	28.4608	-96.8915
Toa Alta	PR	18.3881	-66.2512
Toa Baja	PR	18.4439	-66.2549
Toad Hop	IN	39.458	-87.4643
Toast	NC	36.4967	-80.6355
Toaville	PR	18.4437	-66.2431
Tobaccoville	NC	36.2256	-80.3588
Tobias	NE	40.4185	-97.3366
Tobin	CA	39.9358	-121.2965
Toccoa	GA	34.5821	-83.3272
Toccopola	MS	34.2553	-89.2213
Toco	TX	33.6539	-95.6495
Tocsin	IN	40.8311	-85.1072
Todd Creek	CO	39.9787	-104.8683
Todd Mission	TX	30.2609	-95.83
Toeterville	IA	43.4401	-92.8879
Toftrees	PA	40.8248	-77.8848
Togiak	AK	59.0529	-160.3969
Tohatchi	NM	35.8434	-108.7516
Tok	AK	63.3289	-143.0379
Tokeland	WA	46.7088	-123.9834
Tokeneke	CT	41.0535	-73.4626
Toksook Bay	AK	60.528	-165.1062
Tolani Lake	AZ	35.4298	-110.8412
Tolar	TX	32.3901	-97.9196
Tolchester	MD	39.218	-76.2321
Toledo	IA	41.9902	-92.5803
Toledo	IL	39.2728	-88.2422
Toledo	OH	41.6641	-83.5819
Toledo	OR	44.6197	-123.9337
Toledo	WA	46.4447	-122.8522
Tolleson	AZ	33.4484	-112.256
Tollette	AR	33.8181	-93.8969
Tolley	ND	48.7303	-101.8271
Tolna	ND	47.8257	-98.4382
Tolono	IL	39.9913	-88.2625
Tolsona	AK	62.0678	-146.1203
Tolstoy	SD	45.2081	-99.614
Tolu	KY	37.4337	-88.2448
Toluca	IL	41.0044	-89.1339
Tom Bean	TX	33.5203	-96.4842
Tomah	WI	43.988	-90.5014
Tomahawk	WI	45.479	-89.7118
Tomales	CA	38.247	-122.9054
Tomball	TX	30.0951	-95.6197
Tombstone	AZ	31.7208	-110.0767
Tome	NM	34.739	-106.7252
Tompkinsville	KY	36.7013	-85.693
Toms Brook	VA	38.9465	-78.44
Toms River	NJ	39.9949	-74.1878
Tomás de Castro	PR	18.1841	-66.0186
Tonalea	AZ	36.3217	-110.9667
Tonasket	WA	48.7076	-119.4423
Tonawanda	NY	42.9851	-78.8758
Tonganoxie	KS	39.1079	-95.0791
Tonica	IL	41.2159	-89.07
Tonka Bay	MN	44.9144	-93.5855
Tonkawa	OK	36.6706	-97.315
Tonkawa Tribal Housing	OK	36.6697	-97.2663
Tonopah	AZ	33.488	-112.9308
Tonopah	NV	38.0822	-117.2246
Tonsina	AK	61.5303	-145.1101
Tontitown	AR	36.1674	-94.2421
Tonto	AZ	34.3198	-111.1393
Tonto Basin	AZ	33.8433	-111.3016
Tontogany	OH	41.421	-83.741
Tony	WI	45.4803	-90.9972
Tonyville	CA	36.2474	-119.0904
Tooele	UT	40.5394	-112.3078
Tool	TX	32.2805	-96.1727
Tooleville	CA	36.2878	-119.1154
Toomsboro	GA	32.8224	-83.0826
Toomsuba	MS	32.4303	-88.5071
Toone	TN	35.3565	-88.9542
Top-of-the-World	AZ	33.3477	-110.9997
Topanga	CA	34.0968	-118.606
Topawa	AZ	31.8078	-111.8305
Topaz	CA	38.6381	-119.5018
Topaz Lake	NV	38.6987	-119.5416
Topaz Ranch Estates	NV	38.7357	-119.5008
Topeka	IL	40.3304	-89.9306
Topeka	IN	41.5394	-85.5475
Topeka	KS	39.0347	-95.6948
Topock	AZ	34.72	-114.4788
Toppenish	WA	46.3802	-120.3126
Toppers	OK	35.9662	-95.3197
Topsail Beach	NC	34.3664	-77.6476
Topsfield	MA	42.6394	-70.9553
Topsham	ME	43.9474	-69.9317
Topstone	CT	41.2963	-73.4466
Topton	PA	40.5034	-75.7025
Toquerville	UT	37.2665	-113.2951
Torboy	WA	48.6693	-118.669
Tornado	WV	38.327	-81.8574
Tornillo	TX	31.4367	-106.1032
Toro Canyon	CA	34.423	-119.5607
Toronto	IA	41.9031	-90.8628
Toronto	KS	37.7985	-95.9498
Toronto	OH	40.4579	-80.6096
Toronto	SD	44.5724	-96.6414
Torrance	CA	33.8305	-118.3566
Torreon	NM	35.7932	-107.2124
Torrey	UT	38.3073	-111.4271
Torrington	CT	41.8342	-73.1315
Torrington	WY	42.065	-104.1735
Tortugas	NM	32.2697	-106.7546
Toston	MT	46.1608	-111.4479
Totah Vista	NM	36.7107	-108.2063
Totowa	NJ	40.9034	-74.2198
Touchet	WA	46.0411	-118.6724
Toughkenamon	PA	39.832	-75.7557
Toulon	IL	41.0934	-89.8632
Tovey	IL	39.5883	-89.4486
Tow	TX	30.8877	-98.4641
Towaco	NJ	40.9269	-74.3424
Towamensing Trails	PA	40.9942	-75.5818
Towanda	IL	40.5634	-88.9007
Towanda	KS	37.7925	-96.9931
Towanda	PA	41.7709	-76.4465
Towaoc	CO	37.2126	-108.7265
Tower	MI	45.3518	-84.2937
Tower	MN	47.8158	-92.2747
Tower	ND	46.9263	-97.676
Tower	PA	40.5884	-76.5531
Tower Hill	IL	39.3868	-88.9592
Tower Lakes	IL	42.2278	-88.1552
Town 'n' Country	FL	28.0102	-82.5772
Town Creek	AL	34.6713	-87.4078
Town Line	NY	42.8878	-78.5649
Town and Country	MO	38.6306	-90.4772
Town and Country	WA	47.728	-117.423
Town of Pecos	TX	31.3917	-103.5272
Town of Pines	IN	41.6882	-86.9518
Towner	CO	38.4704	-102.0805
Towner	ND	48.3471	-100.407
Townsend	DE	39.4048	-75.6991
Townsend	MA	42.6767	-71.7098
Townsend	MT	46.3192	-111.5196
Townsend	TN	35.6763	-83.753
Townsend	WI	45.324	-88.5904
Townshend	VT	43.0495	-72.6704
Townville	PA	41.6791	-79.88
Towson	MD	39.3942	-76.6178
Toxey	AL	31.9107	-88.3091
Toyah	TX	31.3125	-103.7946
Toyei	AZ	35.7038	-109.9382
Trabuco Canyon	CA	33.6782	-117.594
Tracy	CA	37.7274	-121.4522
Tracy	MN	44.2404	-95.6209
Tracy	MO	39.3775	-94.7912
Tracy	MT	47.4132	-111.1511
Tracy	TN	35.263	-85.7557
Tracyton	WA	47.6096	-122.6532
Tradesville	SC	34.7709	-80.5502
Tradewinds	TX	27.995	-97.2602
Traer	IA	42.1896	-92.464
Trafalgar	IN	39.4124	-86.1499
Trafford	AL	33.8187	-86.7465
Trafford	PA	40.3846	-79.7576
Trail	MN	47.7833	-95.698
Trail	OR	42.6665	-122.8128
Trail Creek	IN	41.6963	-86.8555
Trail Side	CO	40.249	-103.8432
Trainer	PA	39.824	-75.4048
Tranquillity	CA	36.648	-120.2525
Trappe	MD	38.6635	-76.0519
Trappe	PA	40.1991	-75.4754
Trapper Creek	AK	62.4154	-150.4078
Traskwood	AR	34.4525	-92.6664
Travelers Rest	SC	34.96	-82.445
Traver	CA	36.4541	-119.4837
Traverse	MI	44.7543	-85.603
Travilah	MD	39.0593	-77.2506
Travis Ranch	TX	32.801	-96.4782
Treasure Island	FL	27.7648	-82.7691
Treasure Lake	PA	41.1682	-78.7205
Trego	MT	48.6527	-114.928
Trego	WI	45.9058	-91.8311
Trego-Rohrersville Station	MD	39.4291	-77.6749
Tremont	IL	40.525	-89.489
Tremont	MS	34.2337	-88.2489
Tremont	OH	40.0139	-83.8384
Tremont	PA	40.6302	-76.3912
Tremonton	UT	41.7184	-112.1878
Trempealeau	WI	44.0022	-91.428
Trent	OR	43.9436	-122.8578
Trent	SD	43.9063	-96.6578
Trent	TX	32.4884	-100.1233
Trent Woods	NC	35.082	-77.092
Trenton	FL	29.6092	-82.8146
Trenton	GA	34.8741	-85.5096
Trenton	IA	41.066	-91.6395
Trenton	IL	38.6083	-89.6852
Trenton	KY	36.7209	-87.2622
Trenton	MI	42.1401	-83.1929
Trenton	MO	40.0813	-93.6024
Trenton	NC	35.0633	-77.3546
Trenton	ND	48.0699	-103.8432
Trenton	NE	40.1747	-101.0136
Trenton	NJ	40.2238	-74.7636
Trenton	OH	39.4788	-84.4664
Trenton	SC	33.7406	-81.8409
Trenton	TN	35.9732	-88.9452
Trenton	TX	33.4263	-96.3446
Trenton	UT	41.9139	-111.9358
Tres Arroyos	NM	35.6798	-106.0399
Tres Pinos	CA	36.7904	-121.3106
Tresckow	PA	40.916	-75.9657
Trevorton	PA	40.7841	-76.671
Trevose	PA	40.1509	-74.982
Trexlertown	PA	40.5568	-75.5936
Treynor	IA	41.232	-95.6065
Trezevant	TN	36.0109	-88.6206
Tri-City	OR	42.9893	-123.2999
Tri-Lakes	IN	41.2511	-85.4534
Triadelphia	WV	40.0432	-80.6183
Triana	AL	34.5878	-86.7485
Triangle	VA	38.5472	-77.3185
Tribbey	OK	35.1038	-97.1056
Tribes Hill	NY	42.949	-74.2992
Tribune	KS	38.472	-101.7545
Trilby	FL	28.4564	-82.194
Trilla	IL	39.3751	-88.3507
Trimble	MO	39.4761	-94.5619
Trimble	OH	39.4859	-82.0816
Trimble	TN	36.202	-89.188
Trimont	MN	43.761	-94.7162
Trimountain	MI	47.0557	-88.6586
Trinidad	CA	41.0577	-124.1433
Trinidad	CO	37.1732	-104.4903
Trinidad	TX	32.16	-96.1095
Trinity	AL	34.5974	-87.0814
Trinity	CA	40.8789	-123.5132
Trinity	FL	28.181	-82.6469
Trinity	NC	35.8768	-80.0104
Trinity	TX	30.9445	-95.3736
Trinity Center	CA	40.9841	-122.7083
Trinway	OH	40.1376	-82.0119
Trion	GA	34.5484	-85.3108
Triplett	MO	39.4984	-93.1939
Tripoli	IA	42.8084	-92.2578
Tripp	SD	43.2254	-97.9658
Triumph	IL	41.4993	-89.0199
Triumph	LA	29.3395	-89.4815
Trivoli	IL	40.6975	-89.8891
Trommald	MN	46.5077	-94.0152
Trona	CA	35.8158	-117.3473
Trooper	PA	40.1488	-75.3991
Trophy Club	TX	32.9925	-97.173
Tropic	UT	37.6331	-112.088
Tropical Park	FL	28.3805	-80.7075
Trosky	MN	43.89	-96.2478
Trotwood	OH	39.7918	-84.3218
Troup	TX	32.1458	-95.1226
Trout	LA	31.6967	-92.1797
Trout Creek	MT	47.8342	-115.5837
Trout Lake	WA	45.9978	-121.5288
Trout Valley	IL	42.1957	-88.2507
Trout Valley	NM	33.0362	-108.1893
Troutdale	OR	45.5392	-122.3927
Troutdale	VA	36.696	-81.4375
Troutman	NC	35.7005	-80.8877
Troutville	PA	41.0294	-78.7877
Troutville	VA	37.4167	-79.8781
Trowbridge	CA	38.9264	-121.5148
Trowbridge Park	MI	46.5561	-87.4412
Troxelville	PA	40.8088	-77.2047
Troy	AL	31.802	-85.9671
Troy	ID	46.738	-116.7732
Troy	IL	38.7397	-89.8825
Troy	IN	38.002	-86.799
Troy	KS	39.7852	-95.0941
Troy	MI	42.5839	-83.1455
Troy	MO	38.97	-90.9675
Troy	MT	48.4601	-115.8908
Troy	NC	35.3646	-79.8919
Troy	NH	42.8258	-72.1829
Troy	NY	42.7358	-73.6753
Troy	OH	40.0439	-84.2195
Troy	PA	41.7833	-76.7922
Troy	SC	33.9919	-82.2979
Troy	TN	36.3419	-89.1582
Troy	TX	31.194	-97.3004
Troy	VT	44.9111	-72.4016
Troy Grove	IL	41.4657	-89.0815
Troy Hills	NJ	40.8506	-74.3966
Truchas	NM	36.0367	-105.8125
Truckee	CA	39.3505	-120.1939
Trucksville	PA	41.31	-75.9281
Truesdale	IA	42.7293	-95.1834
Truesdale	MO	38.8131	-91.1221
Trufant	MI	43.3219	-85.3499
Trujillo Alto	PR	18.3596	-66.0127
Truman	MN	43.8279	-94.4366
Trumann	AR	35.6769	-90.526
Trumansburg	NY	42.5403	-76.6636
Trumbauersville	PA	40.4134	-75.3775
Trumbull	NE	40.68	-98.2735
Trumbull Center	CT	41.2424	-73.1835
Truro	IA	41.2098	-93.8467
Trussville	AL	33.6552	-86.5632
Truth or Consequences	NM	33.2376	-107.2762
Truxton	AZ	35.4904	-113.563
Truxton	MO	39.0046	-91.239
Tryon	NC	35.2088	-82.2379
Tryon	NE	41.5584	-100.9536
Tryon	OK	35.8771	-96.9696
Tsaile	AZ	36.3024	-109.2187
Tschetter Colony	SD	43.3683	-97.6933
Tse Bonito	NM	35.6466	-109.007
Tselakai Dezza	UT	37.21	-109.6091
Tualatin	OR	45.3769	-122.7747
Tuba	AZ	36.1251	-111.2467
Tubac	AZ	31.6107	-111.057
Tuckahoe	NJ	39.2892	-74.7497
Tuckahoe	NY	40.9035	-72.4355
Tuckahoe	VA	37.5873	-77.5882
Tucker	AR	34.4395	-91.9519
Tucker	GA	33.8452	-84.2021
Tucker	MS	32.7078	-89.0491
Tuckerman	AR	35.7256	-91.2021
Tuckers Crossroads	TN	36.2066	-86.1676
Tuckerton	NJ	39.5922	-74.3331
Tucson	AZ	32.153	-110.8708
Tucson Estates	AZ	32.1792	-111.1266
Tucson Mountains	AZ	32.2823	-111.0774
Tucumcari	NM	35.1703	-103.705
Tukwila	WA	47.4763	-122.2757
Tula	MS	34.2372	-89.3684
Tulare	CA	36.1994	-119.3419
Tulare	SD	44.7382	-98.5089
Tularosa	NM	33.075	-106.0173
Tulelake	CA	41.9535	-121.4749
Tuleta	TX	28.5767	-97.798
Tulia	TX	34.5379	-101.7744
Tull	AR	34.4412	-92.5859
Tullahassee	OK	35.8348	-95.4469
Tullahoma	TN	35.3733	-86.2183
Tullos	LA	31.8174	-92.3267
Tully	NY	42.7982	-76.1102
Tullytown	PA	40.1408	-74.811
Tulsa	OK	36.1279	-95.9023
Tulsita	TX	28.6423	-97.8181
Tuluksak	AK	61.1045	-160.9381
Tumacacori-Carmen	AZ	31.571	-111.0477
Tumalo	OR	44.1561	-121.328
Tumbling Shoals	AR	35.5471	-91.9675
Tumwater	WA	46.9895	-122.9173
Tunica	MS	34.6881	-90.3809
Tunica Resorts	MS	34.8242	-90.3212
Tunis	TX	30.5423	-96.5273
Tunkhannock	PA	41.5411	-75.9491
Tunnel	WI	44.005	-90.568
Tunnel Hill	GA	34.8554	-85.0368
Tunnelhill	PA	40.4783	-78.5423
Tunnelton	IN	38.7732	-86.3412
Tunnelton	WV	39.3929	-79.7466
Tuntutuliak	AK	60.4103	-162.6697
Tununak	AK	60.6073	-165.1273
Tuolumne	CA	37.9627	-120.242
Tupelo	AR	35.3903	-91.2299
Tupelo	MS	34.2706	-88.7325
Tupelo	OK	34.6027	-96.4208
Tupman	CA	35.2987	-119.3577
Tupper Lake	NY	44.2298	-74.4619
Tuppers Plains	OH	39.1726	-81.8466
Turah	MT	46.8397	-113.8251
Turbeville	SC	33.8895	-80.0161
Turbotville	PA	41.1019	-76.7694
Turin	GA	33.323	-84.6387
Turin	IA	42.0209	-95.9662
Turin	NY	43.6293	-75.4106
Turkey	NC	34.995	-78.1842
Turkey	TX	34.3939	-100.8953
Turkey Creek	AZ	33.8011	-109.9461
Turkey Creek	LA	30.8732	-92.417
Turley	NM	36.7367	-107.7921
Turley	OK	36.2469	-95.9662
Turlock	CA	37.5055	-120.8593
Turner	ME	44.2578	-70.2579
Turner	MI	44.1415	-83.7881
Turner	MT	48.8469	-108.4005
Turner	OR	44.8485	-122.9513
Turner Colony	MT	48.7631	-108.4301
Turners Falls	MA	42.5967	-72.5565
Turnersville	NJ	39.7664	-75.062
Turnerville	WY	42.8624	-110.9007
Turney	MO	39.6376	-94.321
Turon	KS	37.8075	-98.4278
Turpin	OK	36.8705	-100.8825
Turpin Hills	OH	39.1074	-84.375
Turrell	AR	35.3746	-90.2704
Turtle Creek	PA	40.4086	-79.8215
Turtle Lake	MT	47.6701	-114.0857
Turtle Lake	ND	47.5215	-100.8908
Turtle Lake	WI	45.3906	-92.1498
Turtle River	MN	47.5884	-94.7583
Turton	SD	45.049	-98.0974
Tusayan	AZ	35.955	-112.1202
Tuscaloosa	AL	33.2344	-87.5283
Tuscarawas	OH	40.3919	-81.3965
Tuscarora	NY	42.6345	-77.8694
Tuscarora	PA	40.7688	-76.0377
Tuscola	IL	39.7959	-88.2755
Tuscola	TX	32.2115	-99.7983
Tusculum	TN	36.175	-82.7454
Tuscumbia	AL	34.7185	-87.7026
Tuscumbia	MO	38.2371	-92.46
Tushka	OK	34.3186	-96.1673
Tuskahoma	OK	34.6297	-95.2826
Tuskegee	AL	32.4187	-85.6825
Tustin	CA	33.7309	-117.8106
Tustin	MI	44.1009	-85.4589
Tustin	WI	44.1698	-88.8961
Tuttle	CA	37.2965	-120.3789
Tuttle	ND	47.1445	-99.9934
Tuttle	OK	35.3139	-97.7536
Tuttletown	CA	38.0104	-120.4412
Tutuilla	OR	45.6142	-118.7065
Tutwiler	MS	34.0172	-90.4333
Tuxedo	NY	41.242	-74.1717
Tuxedo Park	NY	41.197	-74.2104
Twain	CA	40.0355	-121.0404
Twain Harte	CA	38.0369	-120.2339
Twelve Mile	IN	40.8641	-86.216
Twentynine Palms	CA	34.1478	-116.066
Twilight	PA	40.1158	-79.8936
Twilight	WV	37.9253	-81.6146
Twin	AL	33.9923	-87.8523
Twin	GA	32.5822	-82.1594
Twin Bridges	MT	45.5429	-112.3341
Twin Brooks	SD	45.209	-96.7855
Twin Creeks	MT	46.9106	-113.7266
Twin Falls	ID	42.5647	-114.4606
Twin Forks	NM	32.9385	-105.6464
Twin Grove	IL	40.4793	-89.1015
Twin Groves	AR	35.3292	-92.4057
Twin Hills	AK	59.0818	-160.2806
Twin Hills Colony	MT	48.0168	-111.0698
Twin Lake	MI	43.3685	-86.1836
Twin Lakes	CA	38.1629	-119.3411
Twin Lakes	CO	39.1037	-106.319
Twin Lakes	IA	42.481	-94.6298
Twin Lakes	MN	47.219	-95.6488
Twin Lakes	NM	35.6834	-108.7709
Twin Lakes	OK	35.8685	-97.665
Twin Lakes	VA	38.2498	-78.4428
Twin Lakes	WA	48.2622	-118.3591
Twin Lakes	WI	42.5156	-88.2504
Twin Oaks	MO	38.5658	-90.501
Twin Oaks	OK	36.1974	-94.8378
Twin Rivers	NJ	40.2635	-74.4919
Twin Rocks	PA	40.5026	-78.8568
Twin Valley	MN	47.2589	-96.2592
Twining	MI	44.1152	-83.8122
Twinsburg	OH	41.3226	-81.4431
Twinsburg Heights	OH	41.3064	-81.4579
Twisp	WA	48.361	-120.1171
Two Buttes	CO	37.5607	-102.3966
Two Harbors	MN	47.03	-91.6757
Two Rivers	AK	64.8908	-147.0899
Two Rivers	WI	44.1561	-87.5774
Two Strike	SD	43.2164	-100.9082
Twodot	MT	46.4223	-110.0727
Ty Ty	GA	31.4719	-83.6503
Tyaskin	MD	38.3204	-75.8726
Tybee Island	GA	32.0102	-80.8559
Tye	TX	32.4522	-99.8665
Tygh Valley	OR	45.2418	-121.1693
Tyhee	ID	42.954	-112.4562
Tyler	MN	44.2779	-96.1361
Tyler	TX	32.3173	-95.3059
Tyler Run	PA	39.9305	-76.7011
Tylersburg	PA	41.3828	-79.3165
Tylersville	PA	40.9898	-77.4449
Tylertown	MS	31.1172	-90.1449
Tynan	TX	28.1708	-97.7492
Tyndall	SD	42.9899	-97.8642
Tyndall AFB	FL	30.0894	-85.5991
Tyner	IN	41.4082	-86.3992
Tyonek	AK	61.0994	-151.3389
Tyro	KS	37.0386	-95.8243
Tyro	NC	35.7997	-80.3764
Tyrone	GA	33.4761	-84.5945
Tyrone	NM	32.7099	-108.3027
Tyrone	OK	36.9557	-101.068
Tyrone	PA	40.6765	-78.246
Tyrone Forge	PA	40.6603	-78.2224
Tyronza	AR	35.4868	-90.356
Tysons	VA	38.9214	-77.2276
Ualapue	HI	21.0719	-156.835
Ubly	MI	43.7082	-82.9356
Ucon	ID	43.5929	-111.96
Udall	KS	37.389	-97.1177
Udell	IA	40.7801	-92.7432
Uehling	NE	41.7347	-96.5056
Ugashik	AK	57.6474	-156.9949
Uhland	TX	29.9631	-97.7954
Uhrichsville	OH	40.4041	-81.349
Uintah	UT	41.1414	-111.9324
Ukiah	CA	39.1466	-123.2103
Ukiah	OR	45.1347	-118.9332
Ulen	IN	40.0661	-86.4652
Ulen	MN	47.0782	-96.2582
Ullin	IL	37.2802	-89.1758
Ulm	AR	34.5762	-91.4617
Ulm	MT	47.4214	-111.5233
Ulmer	SC	33.1021	-81.209
Ulster	PA	41.8485	-76.507
Ulysses	KS	37.5773	-101.3549
Ulysses	NE	41.0721	-97.2031
Ulysses	PA	41.9031	-77.7548
Umapine	OR	45.9759	-118.5009
Umatilla	FL	28.927	-81.6642
Umatilla	OR	45.9176	-119.332
Umbarger	TX	34.9564	-102.1094
Umber View Heights	MO	37.6234	-93.8036
Unadilla	GA	32.2573	-83.7359
Unadilla	NE	40.683	-96.2699
Unadilla	NY	42.3274	-75.3149
Unadilla Forks	NY	42.8496	-75.2309
Unalakleet	AK	63.8942	-160.7968
Unalaska	AK	53.9103	-166.529
Uncertain	TX	32.7006	-94.1333
Underhill Center	VT	44.508	-72.8987
Underhill Flats	VT	44.5233	-72.9462
Underwood	IA	41.3802	-95.6825
Underwood	IN	38.5891	-85.7661
Underwood	MN	46.2911	-95.8728
Underwood	ND	47.4564	-101.1412
Underwood-Petersville	AL	34.8761	-87.6982
Unicoi	TN	36.2218	-82.3292
Union	AL	32.9938	-87.9072
Union	CA	37.6028	-122.0188
Union	GA	33.5938	-84.5626
Union	IA	42.2435	-93.0625
Union	IL	42.2316	-88.5448
Union	IN	40.1993	-84.8206
Union	KY	38.9469	-84.6737
Union	LA	30.0861	-90.889
Union	MI	42.0667	-85.1432
Union	MO	38.4379	-90.9958
Union	MS	32.5711	-89.1152
Union	NE	40.8143	-95.9219
Union	NH	43.4912	-71.0231
Union	NJ	40.7674	-74.0323
Union	OH	39.9066	-84.2933
Union	OK	35.3995	-97.9067
Union	OR	45.2089	-117.8679
Union	PA	41.8977	-79.8432
Union	SC	34.7235	-81.6248
Union	TN	36.4271	-89.0477
Union	WA	47.3475	-123.0951
Union	WV	37.5907	-80.54
Union Beach	NJ	40.4475	-74.17
Union Bridge	MD	39.571	-77.1728
Union Center	WI	43.6826	-90.2633
Union Dale	PA	41.713	-75.4832
Union Deposit	PA	40.2933	-76.6807
Union Gap	WA	46.5544	-120.4921
Union Grove	AL	34.4062	-86.4517
Union Grove	TX	32.575	-94.9151
Union Grove	WI	42.6864	-88.0495
Union Hall	VA	37.0221	-79.6808
Union Hill	IL	41.1078	-88.146
Union Hill-Novelty Hill	WA	47.6823	-122.0227
Union Level	VA	36.7071	-78.2318
Union Mill	VA	38.8013	-77.3871
Union Mills	IN	41.4953	-86.7839
Union Park	FL	28.567	-81.2381
Union Point	GA	33.6188	-83.075
Union Springs	AL	32.1395	-85.7146
Union Springs	NY	42.8467	-76.6861
Union Star	MO	39.9794	-94.5982
Union Valley	TX	32.9295	-96.2488
Uniondale	IN	40.8301	-85.2389
Uniondale	NY	40.7176	-73.5947
Uniontown	AL	32.4466	-87.4873
Uniontown	AR	35.5852	-94.447
Uniontown	KS	37.8472	-94.9757
Uniontown	KY	37.7734	-87.9322
Uniontown	OH	40.9594	-81.4037
Uniontown	PA	39.8993	-79.7245
Uniontown	WA	46.5391	-117.0861
Unionville	GA	31.4365	-83.5091
Unionville	IA	40.8181	-92.6958
Unionville	MI	43.6535	-83.4671
Unionville	MO	40.4757	-93.0044
Unionville	MT	46.5464	-112.0852
Unionville	NC	35.0785	-80.5171
Unionville	NV	40.4468	-118.1231
Unionville	NY	41.3015	-74.5622
Unionville	PA	40.9423	-79.9613
Unionville	TN	35.6118	-86.5739
Unionville	VA	38.2578	-77.9771
Unionville Center	OH	40.1371	-83.3413
Uniopolis	OH	40.6023	-84.0857
Unity	IL	37.1521	-89.273
Unity	ME	44.6187	-69.3446
Unity	MO	38.959	-94.4009
Unity	OR	44.4516	-118.1863
Unity	SC	34.8016	-80.6918
Unity	WI	44.8511	-90.3131
Universal	IN	39.6225	-87.4553
Universal	TX	29.552	-98.3076
University	FL	28.5895	-81.2001
University	MO	38.6657	-90.3315
University	MS	34.3655	-89.5379
University Center	VA	39.0624	-77.4456
University Gardens	NY	40.7751	-73.7279
University Heights	IA	41.655	-91.5589
University Heights	OH	41.4948	-81.5349
University Park	IA	41.2855	-92.615
University Park	IL	41.4469	-87.713
University Park	MD	38.9719	-76.9444
University Park	NM	32.2767	-106.7462
University Park	TX	32.8486	-96.7952
University Place	WA	47.2154	-122.5473
University at Buffalo	NY	42.9993	-78.7876
University of California-Davis	CA	38.5377	-121.7579
University of California-Merced	CA	37.3641	-120.4188
University of California-Santa Barbara	CA	34.4178	-119.8467
University of Pittsburgh Bradford	PA	41.9443	-78.6728
University of Pittsburgh Johnstown	PA	40.2626	-78.8296
University of Virginia	VA	38.035	-78.5205
Upham	ND	48.5816	-100.7284
Upland	CA	34.1161	-117.6599
Upland	IN	40.4628	-85.501
Upland	NE	40.3195	-98.9024
Upland	PA	39.8562	-75.3796
Upland Colony	SD	43.8771	-97.9775
Uplands Park	MO	38.6927	-90.2828
Upper Arlington	OH	40.0276	-83.0707
Upper Bear Creek	CO	39.6269	-105.4097
Upper Brookville	NY	40.8475	-73.5629
Upper Elochoman	WA	46.2403	-123.3246
Upper Exeter	PA	41.4045	-75.8547
Upper Fruitland	NM	36.72	-108.3215
Upper Grand Lagoon	FL	30.1756	-85.753
Upper Greenwood Lake	NJ	41.1859	-74.3782
Upper Kalskag	AK	61.5396	-160.3492
Upper Lake	CA	39.1651	-122.9052
Upper Marlboro	MD	38.8165	-76.7537
Upper Montclair	NJ	40.8426	-74.2013
Upper Nyack	NY	41.121	-73.9108
Upper Pohatcong	NJ	40.6774	-75.1557
Upper Red Hook	NY	42.0261	-73.8456
Upper Saddle River	NJ	41.0632	-74.1
Upper Sandusky	OH	40.8307	-83.2707
Upper Santan	AZ	33.1164	-111.7442
Upper Stewartsville	NJ	40.7048	-75.1206
Upper Witter Gulch	CO	39.6611	-105.4268
Upperville	VA	38.9917	-77.8815
Upsala	MN	45.8129	-94.5637
Upton	KY	37.4587	-85.9002
Upton	MA	42.1821	-71.6108
Upton	WY	44.104	-104.6365
Urania	LA	31.8634	-92.2913
Urban Honolulu	HI	21.3243	-157.8476
Urbana	AR	33.1585	-92.4454
Urbana	IA	42.2298	-91.8855
Urbana	IL	40.1101	-88.1973
Urbana	IN	40.8974	-85.7921
Urbana	KS	37.558	-95.3999
Urbana	MD	39.3258	-77.3415
Urbana	MO	37.8435	-93.1676
Urbana	OH	40.1091	-83.755
Urbancrest	OH	39.9015	-83.0882
Urbandale	IA	41.6368	-93.7798
Urbank	MN	46.124	-95.5101
Urbanna	VA	37.6399	-76.5751
Uriah	AL	31.3074	-87.4992
Urich	MO	38.4604	-93.999
Urie	WY	41.3089	-110.3352
Ursa	IL	40.0742	-91.3724
Ursina	PA	39.8153	-79.3325
Ursine	NV	37.9773	-114.2289
Ute	IA	42.0503	-95.7058
Ute Park	NM	36.5467	-105.1038
Utica	IN	38.3394	-85.6558
Utica	KS	38.6427	-100.1698
Utica	KY	37.6017	-87.1124
Utica	MI	42.6287	-83.0233
Utica	MN	43.9772	-91.9495
Utica	MO	39.7456	-93.6286
Utica	MS	32.1073	-90.6222
Utica	MT	46.9678	-110.0935
Utica	NE	40.8953	-97.3453
Utica	NY	43.0964	-75.226
Utica	OH	40.2371	-82.4415
Utica	OK	33.9066	-96.2217
Utica	PA	41.4372	-79.9654
Utica	SC	34.676	-82.9221
Utica	SD	42.9811	-97.4967
Utopia	TX	29.6241	-99.5127
Utqiaġvik	AK	71.2539	-156.7982
Utting	AZ	33.8546	-113.9129
Utuado	PR	18.2691	-66.7063
Uvalda	GA	32.0381	-82.5075
Uvalde	TX	29.2152	-99.7772
Uvalde Estates	TX	29.1687	-99.8361
Vacaville	CA	38.3586	-121.9686
Vader	WA	46.4045	-122.9569
Vadito	NM	36.1929	-105.6753
Vadnais Heights	MN	45.0579	-93.0665
Vado	NM	32.1279	-106.6571
Vaiden	MS	33.3325	-89.7526
Vail	AZ	32.0217	-110.6937
Vail	CO	39.6378	-106.3625
Vail	IA	42.0597	-95.2005
Vail	PA	40.7011	-78.2138
Vails Gate	NY	41.4589	-74.0532
Vaiva Vo	AZ	32.7167	-111.9269
Val Verde	CA	34.4504	-118.6718
Val Verde Park	TX	29.3746	-100.8306
Valatie	NY	42.4131	-73.6778
Valders	WI	44.0681	-87.8858
Valdese	NC	35.7555	-81.5727
Valdez	AK	61.0836	-146.3172
Valdez	CO	37.1258	-104.6729
Valdosta	GA	30.8501	-83.2788
Vale	OR	43.9839	-117.2421
Vale	SD	44.6183	-103.3987
Vale Summit	MD	39.6152	-78.9084
Valencia	NM	34.8053	-106.6869
Valencia	PA	40.6767	-79.9883
Valencia West	AZ	32.1354	-111.1106
Valentine	AZ	35.3885	-113.6591
Valentine	NE	42.8755	-100.5471
Valentine	TX	30.5886	-104.4953
Valera	TX	31.7536	-99.5493
Valeria	IA	41.7298	-93.3255
Valhalla	NY	41.0775	-73.7779
Valier	IL	38.018	-89.0437
Valier	MT	48.3055	-112.2522
Valinda	CA	34.04	-117.9301
Valle	AZ	35.6752	-112.1529
Valle Crucis	NC	36.2156	-81.7966
Valle Hermoso	TX	26.3823	-98.7871
Valle Hill	PR	18.3953	-65.894
Valle Verde	TX	27.6797	-99.201
Valle Vista	AZ	35.4109	-113.8627
Valle Vista	CA	33.7434	-116.8888
Valle Vista	NM	35.584	-106.0584
Valle Vista	TX	26.316	-98.6547
Vallecito	CA	38.0832	-120.4683
Vallejo	CA	38.1069	-122.2623
Valley	AL	32.8014	-85.2044
Valley	IL	39.7072	-90.6494
Valley	ND	46.9226	-98.0041
Valley	NE	41.3118	-96.3555
Valley	OH	41.2336	-81.9396
Valley	WA	48.1729	-117.7245
Valley Acres	CA	35.2087	-119.4107
Valley Bend	WV	38.7694	-79.9279
Valley Brook	OK	35.4027	-97.4814
Valley Center	CA	33.233	-117.0158
Valley Center	KS	37.8336	-97.3649
Valley Cottage	NY	41.1155	-73.9435
Valley Falls	KS	39.3393	-95.4612
Valley Falls	NY	42.9006	-73.5625
Valley Falls	RI	41.9235	-71.3905
Valley Falls	SC	35.0066	-81.9689
Valley Ford	CA	38.3246	-122.9147
Valley Forge	TN	36.3042	-82.1948
Valley Grande	AL	32.4869	-87.0328
Valley Green	PA	40.1567	-76.7946
Valley Grove	WV	40.0863	-80.577
Valley Head	AL	34.5562	-85.623
Valley Head	WV	38.5471	-80.0319
Valley Hi	OH	40.3162	-83.676
Valley Hill	NC	35.2939	-82.4927
Valley Home	CA	37.8272	-120.9143
Valley Mills	TX	31.6568	-97.4726
Valley Park	MO	38.55	-90.4959
Valley Park	MS	32.6314	-90.8507
Valley Park	OK	36.2788	-95.7357
Valley Ranch	CA	39.7403	-120.5649
Valley Springs	AR	36.1538	-92.9897
Valley Springs	CA	38.1894	-120.8253
Valley Springs	SD	43.5821	-96.4659
Valley Stream	NY	40.6647	-73.7049
Valley View	OH	41.3815	-81.6083
Valley View	PA	40.6481	-76.5352
Valley View	TX	33.4771	-97.1567
Valley Wells	CA	35.8807	-117.3357
Valley-Hi	PA	40.0321	-78.1926
Valleyview	OH	39.9639	-83.0723
Valliant	OK	34.0075	-95.0849
Vallonia	IN	38.8485	-86.1007
Valmeyer	IL	38.3058	-90.2983
Valmont	CO	40.0336	-105.2078
Valmy	NV	40.7908	-117.1269
Valparaiso	FL	30.4899	-86.5147
Valparaiso	IN	41.4798	-87.0523
Valparaiso	NE	41.0801	-96.8336
Valrico	FL	27.9191	-82.2313
Vamo	FL	27.2205	-82.4999
Van	TX	32.5239	-95.6376
Van	WV	37.9702	-81.7177
Van Alstyne	TX	33.4217	-96.5832
Van Bibber Lake	IN	39.7292	-86.9298
Van Buren	AR	35.4512	-94.354
Van Buren	IN	40.6158	-85.5039
Van Buren	ME	47.167	-67.9489
Van Buren	MO	37.0144	-91.0069
Van Buren	OH	41.1387	-83.6494
Van Dyne	WI	43.8862	-88.4978
Van Etten	NY	42.1969	-76.5535
Van Horn	TX	31.0407	-104.8342
Van Horne	IA	42.0083	-92.0897
Van Lear	KY	37.7766	-82.7479
Van Meter	IA	41.5246	-93.9442
Van Tassell	WY	42.6643	-104.0913
Van Vleck	TX	29.0281	-95.8846
Van Vleet	MS	33.9832	-88.8972
Van Voorhis	PA	40.1599	-79.9731
Van Wert	IA	40.8707	-93.7922
Van Wert	OH	40.8648	-84.5885
Van Wyck	SC	34.8556	-80.8293
Vance	AL	33.174	-87.2266
Vance	SC	33.4364	-80.4202
Vanceboro	ME	45.5672	-67.4292
Vanceboro	NC	35.3031	-77.1567
Vanceburg	KY	38.5945	-83.3236
Vancleave	MS	30.5459	-88.6734
Vancouver	WA	45.6372	-122.5966
Vandalia	IL	38.9746	-89.1107
Vandalia	MI	41.9228	-85.9156
Vandalia	MO	39.3081	-91.4895
Vandalia	OH	39.879	-84.1922
Vandemere	NC	35.1927	-76.6617
Vandenberg	CA	34.7117	-120.4619
Vandenberg AFB	CA	34.728	-120.5065
Vander	NC	35.0383	-78.7854
Vanderbilt	MI	45.1436	-84.6639
Vanderbilt	PA	40.034	-79.6628
Vanderbilt	TX	28.8208	-96.6096
Vandercook Lake	MI	42.1914	-84.3855
Vandergrift	PA	40.5994	-79.5755
Vandervoort	AR	34.3798	-94.3649
Vanderwagen	NM	35.2745	-108.7444
Vandiver	AL	33.4589	-86.5292
Vandiver	MO	39.1611	-91.8476
Vandling	PA	41.6275	-75.4743
Vanduser	MO	36.991	-89.6865
Vanleer	TN	36.2367	-87.4483
Vanlue	OH	40.9741	-83.4848
Vann Crossroads	NC	35.1701	-78.4041
Vanndale	AR	35.3153	-90.7711
Vanoss	OK	34.7578	-96.8712
Vansant	VA	37.2353	-82.0963
Vantage	WA	46.9452	-119.9921
Vardaman	MS	33.8822	-89.1778
Varina	IA	42.6586	-94.898
Varna	IL	41.0352	-89.2243
Varna	NY	42.4526	-76.4382
Varnado	LA	30.8953	-89.8319
Varnamtown	NC	33.9458	-78.2327
Varnell	GA	34.9016	-84.9651
Varnville	SC	32.852	-81.0802
Vashon	WA	47.4112	-122.4551
Vass	NC	35.2539	-79.2846
Vassar	KS	38.6486	-95.61
Vassar	MI	43.3708	-83.5775
Vassar College	NY	41.6871	-73.8923
Vaughn	MT	47.5523	-111.5609
Vaughn	NM	34.6072	-105.2126
Vaughn	WA	47.358	-122.7825
Vaughnsville	OH	40.8802	-84.1453
Vauxhall	NJ	40.7174	-74.2838
Vayas	PR	18.054	-66.5857
Veazie	ME	44.8474	-68.7142
Veblen	SD	45.862	-97.2869
Veedersburg	IN	40.1153	-87.2572
Vega	TX	35.2453	-102.4292
Vega Alta	PR	18.4152	-66.3212
Vega Baja	PR	18.4411	-66.399
Veguita	NM	34.5147	-106.7679
Velarde	NM	36.1593	-105.9588
Velda	MO	38.6941	-90.2934
Velda Village Hills	MO	38.6922	-90.2877
Velma	OK	34.4564	-97.6638
Velpen	IN	38.3553	-87.1055
Velva	ND	48.0582	-100.9329
Venango	NE	40.7637	-102.0442
Venango	PA	41.7727	-80.1121
Venedocia	OH	40.785	-84.4559
Venedy	IL	38.3966	-89.6456
Venersborg	WA	45.786	-122.4716
Veneta	OR	44.0472	-123.3513
Venetian	IL	42.4061	-88.0455
Venetie	AK	67.0207	-146.3743
Venice	FL	27.117	-82.4152
Venice	IL	38.672	-90.1693
Venice	LA	29.2876	-89.3644
Venice	NE	41.2393	-96.3519
Venice Gardens	FL	27.0737	-82.4133
Ventana	AZ	32.468	-112.2434
Ventnor	NJ	39.342	-74.4826
Ventress	LA	30.6789	-91.4305
Ventura	IA	43.1289	-93.4659
Ventura	NM	32.2438	-107.6832
Venturia	ND	45.9969	-99.5483
Venus	TX	32.4324	-97.1018
Vera	OK	36.4526	-95.8929
Vera Cruz	IN	40.7014	-85.0797
Verandah	FL	26.6988	-81.7397
Verde	AZ	34.7119	-111.9941
Verdel	NE	42.8114	-98.1933
Verden	OK	35.0833	-98.0861
Verdi	CA	39.527	-120.0234
Verdi	NV	39.5214	-119.9839
Verdigre	NE	42.5972	-98.0356
Verdigris	OK	36.2535	-95.6604
Verdon	NE	40.1491	-95.7112
Verdon	SD	45.2442	-98.0992
Verdunville	WV	37.8561	-82.0581
Vergas	MN	46.6488	-95.8021
Vergennes	IL	37.9019	-89.3402
Vergennes	VT	44.1677	-73.2553
Verlot	WA	48.102	-121.7592
Vermilion	IL	39.5802	-87.588
Vermilion	OH	41.408	-82.3173
Vermillion	KS	39.7189	-96.2651
Vermillion	MN	44.6697	-92.9634
Vermillion	SD	42.7814	-96.9254
Vermont	IL	40.2957	-90.429
Vermontville	MI	42.6267	-85.0276
Vernal	UT	40.4517	-109.538
Verndale	MN	46.3969	-95.0122
Vernon	AL	33.7588	-88.1143
Vernon	AZ	34.2479	-109.6899
Vernon	CA	34.0011	-118.2109
Vernon	CO	39.9396	-102.3069
Vernon	FL	30.6122	-85.7003
Vernon	IL	38.8014	-89.0875
Vernon	IN	38.9854	-85.61
Vernon	MI	42.9394	-84.0336
Vernon	NY	43.0792	-75.5386
Vernon	OK	35.2265	-95.9386
Vernon	TX	34.1477	-99.3004
Vernon	UT	40.0956	-112.4458
Vernon	WI	42.879	-88.2666
Vernon Center	MN	43.9624	-94.1669
Vernon Center	NJ	41.1888	-74.504
Vernon Hills	IL	42.2344	-87.9611
Vernon Valley	NJ	41.2422	-74.4861
Vernonburg	GA	31.9662	-81.1206
Vernonia	OR	45.864	-123.1836
Vero Beach	FL	27.6472	-80.3931
Vero Beach South	FL	27.6128	-80.4181
Vero Lake Estates	FL	27.7463	-80.5283
Verona	IL	41.2157	-88.5049
Verona	KY	38.8052	-84.6637
Verona	MO	36.9622	-93.7904
Verona	MS	34.1897	-88.7205
Verona	ND	46.3626	-98.0772
Verona	NY	43.1367	-75.5717
Verona	OH	39.9013	-84.506
Verona	PA	40.5057	-79.8419
Verona	VA	38.1943	-79.0095
Verona	WI	42.9901	-89.5389
Verona Walk	FL	26.086	-81.6797
Verplanck	NY	41.2543	-73.9612
Versailles	IL	39.8839	-90.659
Versailles	IN	39.0635	-85.2566
Versailles	KY	38.0491	-84.725
Versailles	MO	38.4334	-92.846
Versailles	OH	40.2223	-84.4827
Versailles	PA	40.3182	-79.8308
Vesper	WI	44.4805	-89.9676
Vesta	MN	44.5066	-95.4141
Vestavia Hills	AL	33.4625	-86.7395
Veteran	WY	41.9627	-104.3863
Vevay	IN	38.7406	-85.0822
Veyo	UT	37.3375	-113.693
Vian	OK	35.5042	-94.9698
Vibbard	MO	39.3875	-94.1441
Viborg	SD	43.1722	-97.0824
Viburnum	MO	37.7151	-91.1308
Vicco	KY	37.2161	-83.0608
Vici	OK	36.1488	-99.2994
Vickery	OH	41.3769	-82.9415
Vicksburg	AZ	33.7293	-113.8254
Vicksburg	IN	39.0885	-87.198
Vicksburg	MI	42.123	-85.5383
Vicksburg	MS	32.322	-90.8816
Vicksburg	PA	40.9384	-76.9905
Victor	CA	38.1385	-121.1988
Victor	CO	38.7087	-105.1419
Victor	IA	41.7306	-92.2948
Victor	ID	43.6016	-111.1108
Victor	MT	46.4161	-114.1492
Victor	NY	42.9821	-77.4098
Victoria	AR	35.7574	-90.0601
Victoria	IL	41.0336	-90.0873
Victoria	KS	38.8538	-99.1474
Victoria	MN	44.8621	-93.6584
Victoria	MS	34.839	-89.6154
Victoria	TX	28.8285	-96.986
Victoria	VA	36.9944	-78.2243
Victoria Vera	TX	26.3181	-98.693
Victorville	CA	34.5277	-117.3536
Victory	NY	43.0919	-73.5918
Victory Gardens	NJ	40.8761	-74.5435
Victory Lakes	NJ	39.6306	-74.9692
Vida	MT	47.8339	-105.4925
Vidalia	GA	32.2121	-82.4022
Vidalia	LA	31.5668	-91.4404
Vidette	GA	33.0361	-82.244
Vidor	TX	30.1281	-93.9917
Vienna	GA	32.0927	-83.7868
Vienna	IL	37.4136	-88.8866
Vienna	LA	32.6092	-92.6481
Vienna	MD	38.4811	-75.8318
Vienna	MO	38.1878	-91.9506
Vienna	NJ	40.8722	-74.8725
Vienna	SD	44.7032	-97.5
Vienna	VA	38.8986	-77.2583
Vienna	WV	39.3228	-81.5298
Vienna Bend	LA	31.7397	-93.0346
Vienna Center	OH	41.2345	-80.6541
Vieques	PR	18.1485	-65.444
Viera East	FL	28.2622	-80.7146
Viera West	FL	28.2452	-80.7403
View Park-Windsor Hills	CA	33.9945	-118.3478
Viking	MN	48.2182	-96.4068
Vilano Beach	FL	29.9303	-81.3011
Vilas	CO	37.3737	-102.4474
Vilas	SD	44.0084	-97.5956
Villa Calma	PR	18.4428	-66.2322
Villa Esperanza	PR	18.4262	-66.2312
Villa Grove	IL	39.8645	-88.1597
Villa Heights	VA	36.7022	-79.8946
Villa Hills	KY	39.0655	-84.598
Villa Hugo I	PR	18.3976	-65.8908
Villa Hugo II	PR	18.3999	-65.8932
Villa Pancho	TX	25.8843	-97.4157
Villa Park	CA	33.818	-117.8113
Villa Park	IL	41.8856	-87.9782
Villa Quintero	PR	18.4254	-66.235
Villa Rica	GA	33.7284	-84.9167
Villa Ridge	MO	38.4657	-90.8823
Villa Sin Miedo	PR	18.2565	-65.8729
Villa Verde	TX	26.1301	-97.996
Villa de Sabana	PR	18.4346	-66.1901
Villa del Sol	TX	26.1919	-97.5819
Village Green	NY	43.1331	-76.3135
Village Green-Green Ridge	PA	39.8639	-75.4257
Village Shires	PA	40.2001	-74.9706
Village St. George	LA	30.3598	-91.0672
Village of Clarkston	MI	42.7321	-83.4211
Village of Four Seasons	MO	38.1962	-92.7136
Village of Grosse Pointe Shores	MI	42.4513	-82.8704
Village of Oak Creek (Big Park)	AZ	34.7813	-111.7606
Village of the Branch	NY	40.8534	-73.1822
Villalba	PR	18.1278	-66.4819
Villanova	PA	40.0405	-75.341
Villanueva	NM	35.2659	-105.3602
Villard	MN	45.7134	-95.2699
Villarreal	TX	26.3071	-98.6443
Villas	FL	26.5505	-81.8678
Villas	NJ	39.0163	-74.936
Villas del Sol	PR	18.4489	-66.2299
Ville Platte	LA	30.6899	-92.2742
Villisca	IA	40.9299	-94.9811
Vilonia	AR	35.0787	-92.2154
Vina	AL	34.3762	-88.0606
Vina	CA	39.9342	-122.0517
Vincennes	IN	38.6766	-87.51
Vincent	AL	33.3831	-86.4025
Vincent	CA	34.0983	-117.9238
Vincent	IA	42.5919	-94.0189
Vincent	OH	39.3753	-81.6712
Vincentown	NJ	39.9363	-74.7512
Vinco	PA	40.4099	-78.8449
Vine Grove	KY	37.8119	-85.9844
Vine Hill	CA	38.0071	-122.0873
Vinegar Bend	AL	31.2591	-88.3673
Vineland	CO	38.2447	-104.4599
Vineland	MN	46.1793	-93.7812
Vineland	NJ	39.465	-74.9971
Vineyard	CA	38.474	-121.324
Vineyard	UT	40.3051	-111.7548
Vineyard Haven	MA	41.4572	-70.6075
Vineyard Lake	MI	42.0904	-84.2173
Vineyards	FL	26.2305	-81.7279
Vining	IA	41.991	-92.3873
Vining	KS	39.5673	-97.2936
Vining	MN	46.2574	-95.5359
Vinings	GA	33.8592	-84.4678
Vinita	OK	36.6488	-95.161
Vinita Park	MO	38.6888	-90.3392
Vinton	IA	42.1631	-92.0262
Vinton	LA	30.1954	-93.5822
Vinton	OH	38.9804	-82.3323
Vinton	TX	31.9595	-106.5935
Vinton	VA	37.2742	-79.8882
Vintondale	PA	40.4807	-78.9108
Viola	AR	36.3992	-91.987
Viola	DE	39.0429	-75.5715
Viola	ID	46.8389	-117.0188
Viola	IL	41.2053	-90.5862
Viola	KS	37.4829	-97.6444
Viola	NY	41.1261	-74.0834
Viola	TN	35.5424	-85.8596
Viola	WI	43.5082	-90.674
Violet	LA	29.8967	-89.8929
Violet Hill	AR	36.1529	-91.8397
Virden	IL	39.5061	-89.7711
Virden	NM	32.6889	-109.0013
Virgie	KY	37.3323	-82.5824
Virgil	IL	41.9557	-88.529
Virgil	KS	37.9805	-96.0112
Virgil	NY	42.5141	-76.2001
Virgil	SD	44.2909	-98.4276
Virgilina	VA	36.5457	-78.7752
Virgin	UT	37.1947	-113.2055
Virginia	IL	39.9529	-90.2104
Virginia	MN	47.528	-92.5176
Virginia	MT	45.2962	-111.9369
Virginia	NE	40.2459	-96.4988
Virginia	NV	39.3075	-119.6483
Virginia Beach	VA	36.7795	-76.0291
Virginia Gardens	FL	25.8095	-80.2975
Virginia Lakes	CA	38.0435	-119.2599
Virginville	PA	40.5171	-75.8573
Viroqua	WI	43.5605	-90.886
Visalia	CA	36.328	-119.3285
Vista	CA	33.1897	-117.2386
Vista	MO	37.9888	-93.6642
Vista Center	NJ	40.159	-74.3223
Vista Santa Rosa	CA	33.6215	-116.2088
Vista West	WY	42.8624	-106.4367
Vistula	IN	41.7488	-85.7123
Vivian	LA	32.8711	-93.9862
Vivian	SD	43.9273	-100.3011
Vivian	WV	37.4172	-81.4922
Voladoras	PR	18.3786	-67.0861
Volant	PA	41.1124	-80.2599
Volcano	CA	38.4506	-120.6218
Volcano	HI	19.4864	-155.2774
Volcano Golf Course	HI	19.4424	-155.2788
Volente	TX	30.4453	-97.9079
Volga	IA	42.8029	-91.5423
Volga	SD	44.3218	-96.9222
Volin	SD	42.9586	-97.1812
Volo	IL	42.3303	-88.1587
Volta	CA	37.0824	-120.9145
Voltaire	ND	48.0187	-100.844
Von Ormy	TX	29.2774	-98.6574
Vona	CO	39.3021	-102.7434
Vonore	TN	35.5972	-84.2345
Voorhees	NJ	40.4822	-74.4925
Voorheesville	NY	42.6537	-73.9343
Vowinckel	PA	41.4047	-79.2313
Vredenburgh	AL	31.8232	-87.3181
Vázquez	PR	18.0684	-66.2332
WaKeeney	KS	39.0234	-99.8815
Wabash	IN	40.8028	-85.8292
Wabasha	MN	44.3711	-92.0457
Wabasso	FL	27.7503	-80.4434
Wabasso	MN	44.4025	-95.2554
Wabasso Beach	FL	27.7537	-80.3976
Wabaunsee	KS	39.1436	-96.3423
Wabbaseka	AR	34.3598	-91.7938
Wabeno	WI	45.4394	-88.6581
Wachapreague	VA	37.6064	-75.6893
Wacissa	FL	30.3535	-84.001
Waco	GA	33.7026	-85.1892
Waco	MO	37.247	-94.6003
Waco	NC	35.3626	-81.4293
Waco	NE	40.897	-97.4617
Waco	TX	31.558	-97.1898
Waconia	MN	44.8415	-93.7901
Wacousta	MI	42.8169	-84.691
Waddington	NY	44.8613	-75.1972
Wade	MS	30.6297	-88.5558
Wade	NC	35.1634	-78.7397
Wade Hampton	SC	34.8827	-82.3317
Wadena	IA	42.8397	-91.6594
Wadena	MN	46.4472	-95.1267
Wadesboro	NC	34.9638	-80.0747
Wadesville	IN	38.1038	-87.7902
Wading River	NY	40.9536	-72.8149
Wadley	AL	33.1234	-85.5686
Wadley	GA	32.8648	-82.4028
Wadsworth	IL	42.4507	-87.9251
Wadsworth	NV	39.6322	-119.289
Wadsworth	NY	42.8214	-77.8939
Wadsworth	OH	41.0274	-81.7322
Wadsworth	TX	28.8299	-95.9145
Waelder	TX	29.6945	-97.2978
Wagener	SC	33.6513	-81.3626
Waggaman	LA	29.9378	-90.2312
Waggoner	IL	39.3775	-89.6526
Wagner	PA	40.6777	-77.3847
Wagner	SD	43.0769	-98.2914
Wagon Mound	NM	36.0047	-104.7092
Wagon Wheel	AZ	34.1975	-110.0271
Wagoner	OK	35.9657	-95.3777
Wagram	NC	34.8891	-79.3652
Wahak Hotrontk	AZ	32.1747	-112.3663
Wahiawa	HI	21.5007	-158.018
Wahkon	MN	46.12	-93.5224
Wahneta	FL	27.9587	-81.7288
Wahoo	NE	41.2171	-96.6178
Wahpeton	IA	43.3695	-95.1759
Wahpeton	ND	46.2721	-96.6122
Waiahole-Waikane	HI	21.4898	-157.866
Waialua	HI	21.5674	-158.1205
Waianae	HI	21.4518	-158.182
Waihee-Waiehu	HI	20.9239	-156.5076
Waikapu	HI	20.8367	-156.5306
Waikele	HI	21.4026	-158.0058
Waikoloa	HI	19.9442	-155.8053
Waikoloa Beach Resort	HI	19.9306	-155.8779
Wailea	HI	20.6824	-156.4353
Wailua	HI	22.0545	-159.3372
Wailua Homesteads	HI	22.0692	-159.3814
Wailuku	HI	20.8855	-156.5036
Waimalu	HI	21.3912	-157.9334
Waimanalo	HI	21.3421	-157.7302
Waimanalo Beach	HI	21.3299	-157.694
Waimea	HI	20.0103	-155.6255
Wainaku	HI	19.7438	-155.0998
Wainiha	HI	22.1921	-159.5467
Wainscott	NY	40.9548	-72.2553
Wainwright	AK	70.6582	-159.9852
Wainwright	OK	35.6135	-95.5656
Waiohinu	HI	19.0714	-155.6144
Waipahu	HI	21.3849	-158.011
Waipio	HI	21.4144	-157.9966
Waipio Acres	HI	21.4688	-158.0173
Waite Hill	OH	41.6087	-81.3888
Waite Park	MN	45.5209	-94.243
Waitsburg	WA	46.2698	-118.1509
Waitsfield	VT	44.1833	-72.8345
Waka	TX	36.2816	-101.0441
Wakarusa	IN	41.5312	-86.0133
Wakarusa	KS	38.8938	-95.7049
Wake	TX	33.4238	-94.127
Wake Forest	NC	35.9644	-78.5133
Wakefield	KS	39.2164	-97.0188
Wakefield	MA	42.5044	-71.0641
Wakefield	MI	46.4769	-89.9334
Wakefield	NE	42.2667	-96.8629
Wakefield	PA	39.777	-76.1839
Wakefield	VA	38.8247	-77.243
Wakefield-Peace Dale	RI	41.4461	-71.5003
Wakeman	OH	41.2532	-82.4027
Wakita	OK	36.8819	-97.9239
Wakonda	SD	43.0081	-97.106
Wakpala	SD	45.6594	-100.5355
Wakulla	NC	34.797	-79.256
Walbridge	OH	41.5861	-83.4874
Walcott	AR	36.0461	-90.6705
Walcott	IA	41.5873	-90.7805
Walcott	ND	46.5505	-96.9376
Walden	CO	40.7316	-106.2813
Walden	NY	41.56	-74.1882
Walden	TN	35.1635	-85.3099
Waldenburg	AR	35.5653	-90.9346
Waldo	AL	33.3871	-86.0411
Waldo	AR	33.3519	-93.2954
Waldo	FL	29.792	-82.1669
Waldo	KS	39.12	-98.7983
Waldo	OH	40.4598	-83.0848
Waldo	WI	43.677	-87.9479
Waldoboro	ME	44.0933	-69.3784
Waldorf	MD	38.6092	-76.9198
Waldorf	MN	43.9331	-93.6976
Waldport	OR	44.4184	-124.0662
Waldron	AR	34.9033	-94.0948
Waldron	IN	39.4536	-85.6629
Waldron	KS	37.0018	-98.1825
Waldron	MI	41.7242	-84.4188
Waldwick	NJ	41.0134	-74.1252
Wales	AK	65.6132	-168.0683
Wales	ND	48.8934	-98.5992
Wales	UT	39.4852	-111.6361
Wales	WI	43.0058	-88.3704
Walesboro	IN	39.1425	-85.9119
Waleska	GA	34.317	-84.551
Walford	IA	41.8798	-91.8306
Walhalla	ND	48.921	-97.917
Walhalla	SC	34.7695	-83.0555
Walker	CA	38.5185	-119.4731
Walker	IA	42.2875	-91.7815
Walker	LA	30.4864	-90.8656
Walker	MI	42.9966	-85.7564
Walker	MN	47.0908	-94.5869
Walker	MO	37.8989	-94.2311
Walker Lake	NV	38.6458	-118.7563
Walker Mill	MD	38.8756	-76.8854
Walker Valley	NY	41.6424	-74.3709
Walkersville	MD	39.4743	-77.3634
Walkerton	IN	41.4657	-86.4825
Walkertown	NC	36.1497	-80.1689
Walkerville	MI	43.7147	-86.1259
Walkerville	MT	46.0366	-112.5395
Wall	PA	40.3916	-79.7859
Wall	SD	43.9941	-102.2449
Wall Lake	IA	42.2673	-95.0932
Wall Lake	IN	41.7315	-85.2009
Wall Lane	AZ	32.6573	-114.7105
Walla Walla	WA	46.067	-118.337
Walla Walla East	WA	46.046	-118.3032
Wallace	CA	38.1998	-120.9642
Wallace	FL	30.6733	-87.1958
Wallace	ID	47.4736	-115.9225
Wallace	IN	39.9871	-87.1471
Wallace	KS	38.9127	-101.593
Wallace	LA	30.0246	-90.659
Wallace	NC	34.7379	-77.9906
Wallace	NE	40.8376	-101.1645
Wallace	SC	34.7231	-79.8403
Wallace	SD	45.0845	-97.4781
Wallace	WV	39.4072	-80.4911
Wallace Ridge	LA	31.6841	-91.8287
Wallaceton	PA	40.9656	-78.2876
Walland	TN	35.732	-83.8068
Wallburg	NC	36.0131	-80.1669
Walled Lake	MI	42.5372	-83.4737
Wallenpaupack Lake Estates	PA	41.3969	-75.2727
Waller	PA	41.237	-76.4156
Waller	TX	30.0724	-95.9316
Waller	WA	47.2043	-122.3678
Wallingford	IA	43.3203	-94.7922
Wallingford	VT	43.4727	-72.966
Wallingford Center	CT	41.4499	-72.8183
Wallington	NJ	40.8531	-74.1063
Wallins Creek	KY	36.83	-83.4175
Wallis	TX	29.632	-96.0635
Wallkill	NY	41.6084	-74.1646
Walloon Lake	MI	45.2719	-84.9412
Wallowa	OR	45.5703	-117.5286
Wallowa Lake	OR	45.3005	-117.2152
Walls	MS	34.9259	-90.1677
Wallsburg	UT	40.3869	-111.4195
Wallula	WA	46.0847	-118.9056
Walnut	CA	34.0372	-117.8556
Walnut	IA	41.4895	-95.2197
Walnut	IL	41.5571	-89.5913
Walnut	KS	37.6036	-95.0741
Walnut	MS	34.9497	-88.9245
Walnut Cove	NC	36.2935	-80.1409
Walnut Creek	AZ	35.1312	-114.1266
Walnut Creek	CA	37.9027	-122.0405
Walnut Creek	NC	35.3094	-77.8747
Walnut Creek	OH	40.5465	-81.7296
Walnut Grove	AL	34.0646	-86.2872
Walnut Grove	CA	38.2506	-121.535
Walnut Grove	GA	33.7479	-83.85
Walnut Grove	MN	44.225	-95.4692
Walnut Grove	MO	37.4112	-93.548
Walnut Grove	MS	32.5932	-89.4578
Walnut Grove	TN	35.0479	-88.0641
Walnut Hill	IL	38.4779	-89.0444
Walnut Hill	TN	36.5679	-82.2657
Walnut Park	CA	33.9682	-118.2219
Walnut Ridge	AR	36.0848	-90.9468
Walnut Springs	TX	32.057	-97.7506
Walnutport	PA	40.7515	-75.5952
Walnuttown	PA	40.4467	-75.8405
Walpole	MA	42.1339	-71.2403
Walpole	NH	43.0783	-72.4248
Walsenburg	CO	37.6306	-104.7817
Walsh	CO	37.3861	-102.2799
Walshville	IL	39.069	-89.619
Walstonburg	NC	35.5961	-77.698
Walterboro	SC	32.9009	-80.6759
Walterhill	TN	35.9573	-86.3678
Walters	MN	43.6049	-93.6743
Walters	OK	34.3584	-98.3569
Walthall	MS	33.6067	-89.2791
Waltham	MA	42.3889	-71.2423
Waltham	MN	43.8193	-92.8746
Walthill	NE	42.1489	-96.4929
Walthourville	GA	31.772	-81.6209
Walton	IN	40.6623	-86.2441
Walton	KS	38.1187	-97.2583
Walton	KY	38.8624	-84.615
Walton	NE	40.7962	-96.5653
Walton	NY	42.1698	-75.1305
Walton Hills	OH	41.3709	-81.5587
Walton Park	NY	41.314	-74.2251
Waltonville	IL	38.2161	-89.0382
Walworth	NY	43.1396	-77.2792
Walworth	WI	42.5305	-88.5939
Wamac	IL	38.4909	-89.1479
Wamego	KS	39.2053	-96.3101
Wamic	OR	45.2256	-121.2927
Wampsville	NY	43.0774	-75.7115
Wampum	PA	40.8851	-80.3404
Wamsutter	WY	41.668	-107.9791
Wanakah	NY	42.7436	-78.9025
Wanamassa	NJ	40.2368	-74.0289
Wanamie	PA	41.1745	-76.0422
Wanamingo	MN	44.3028	-92.7873
Wanaque	NJ	41.0424	-74.2886
Wanatah	IN	41.4306	-86.8923
Wanblee	SD	43.5714	-101.6609
Wanchese	NC	35.8402	-75.6417
Wanda	MN	44.3132	-95.2135
Wanette	OK	34.9626	-97.0317
Wann	NE	41.1419	-96.3642
Wann	OK	36.9147	-95.8047
Wanship	UT	40.8168	-111.4151
Wantagh	NY	40.6679	-73.5105
Wapakoneta	OH	40.5652	-84.1907
Wapanucka	OK	34.3735	-96.4251
Wapato	WA	46.4436	-120.4215
Wapella	IL	40.2218	-88.9612
Wapello	IA	41.1772	-91.189
Wappingers Falls	NY	41.5982	-73.9169
War	WV	37.31	-81.6763
Warba	MN	47.1356	-93.2701
Ward	AR	35.0138	-91.9577
Ward	CO	40.073	-105.5148
Ward	SC	33.8573	-81.7313
Ward	SD	44.1548	-96.4626
Wardell	MO	36.3538	-89.8153
Warden	WA	46.9673	-119.0528
Wardensville	WV	39.0788	-78.5903
Wardner	ID	47.519	-116.1357
Wardsboro	VT	43.0438	-72.7884
Wardsville	MO	38.4918	-92.1825
Wardville	OK	34.6546	-96.0309
Ware	MA	42.2501	-72.2477
Ware Place	SC	34.6247	-82.3848
Ware Shoals	SC	34.3878	-82.2433
Wareham Center	MA	41.7475	-70.7201
Waresboro	GA	31.2475	-82.472
Waretown	NJ	39.7898	-74.1933
Warfield	KY	37.8391	-82.4223
Warfield	VA	36.896	-77.819
Warfordsburg	PA	39.7511	-78.1889
Warm Beach	WA	48.1651	-122.3477
Warm Mineral Springs	FL	27.0469	-82.2704
Warm River	ID	44.121	-111.321
Warm Spring Creek	MT	47.1847	-109.2826
Warm Springs	AR	36.4831	-91.049
Warm Springs	CA	33.7067	-117.3343
Warm Springs	GA	32.8872	-84.6786
Warm Springs	OR	44.7913	-121.2477
Warm Springs	VA	38.045	-79.7787
Warminster Heights	PA	40.1884	-75.0841
Warner	NH	43.2843	-71.8241
Warner	OK	35.4917	-95.3089
Warner	SD	45.3252	-98.4952
Warner Robins	GA	32.5971	-83.6539
Warner Valley	CA	40.4044	-121.3406
Warr Acres	OK	35.5261	-97.6181
Warren	AR	33.6118	-92.0677
Warren	IL	42.4948	-89.9912
Warren	IN	40.6877	-85.4246
Warren	MA	42.2183	-72.1856
Warren	MI	42.4929	-83.025
Warren	MN	48.194	-96.7688
Warren	OH	41.2396	-80.816
Warren	OR	45.816	-122.8827
Warren	PA	41.8429	-79.1439
Warren	TX	30.6126	-94.4229
Warren AFB	WY	41.1471	-104.8616
Warren Park	IN	39.7832	-86.0517
Warrens	WI	44.1274	-90.5211
Warrensburg	IL	39.932	-89.0628
Warrensburg	MO	38.7624	-93.7253
Warrensburg	NY	43.5109	-73.7698
Warrensville Heights	OH	41.4372	-81.5218
Warrenton	GA	33.4061	-82.6654
Warrenton	MO	38.8191	-91.1379
Warrenton	NC	36.399	-78.157
Warrenton	OR	46.1731	-123.9297
Warrenton	VA	38.7178	-77.7973
Warrenville	IL	41.821	-88.1875
Warrenville	SC	33.547	-81.8017
Warrington	FL	30.3844	-87.2938
Warrington	IN	39.9087	-85.6353
Warrior	AL	33.8149	-86.8157
Warrior Run	PA	41.1886	-75.9496
Warriors Mark	PA	40.7028	-78.1315
Warroad	MN	48.9171	-95.328
Warsaw	IL	40.351	-91.428
Warsaw	IN	41.2461	-85.8485
Warsaw	KY	38.7836	-84.8925
Warsaw	MN	44.2622	-93.3769
Warsaw	MO	38.2493	-93.367
Warsaw	NC	34.9996	-78.0927
Warsaw	NY	42.7428	-78.1408
Warsaw	OH	40.3356	-82.001
Warsaw	VA	37.9604	-76.7609
Warson Woods	MO	38.6068	-90.3912
Wartburg	TN	36.104	-84.5864
Warthen	GA	33.0948	-82.8049
Wartrace	TN	35.5253	-86.3301
Warwick	GA	31.8298	-83.9206
Warwick	ND	47.8531	-98.7059
Warwick	NY	41.2552	-74.3547
Warwick	OK	35.6903	-97.005
Warwick	RI	41.7031	-71.4203
Wasco	CA	35.5938	-119.3671
Wasco	OR	45.5917	-120.6975
Waseca	MN	44.0815	-93.504
Washam	WY	41.0056	-109.6991
Washburn	IA	42.4103	-92.2669
Washburn	IL	40.9203	-89.2918
Washburn	ME	46.7884	-68.1396
Washburn	MO	36.5888	-93.9657
Washburn	ND	47.294	-101.0278
Washburn	TX	35.1692	-101.57
Washburn	WI	46.6767	-90.9013
Washington	AR	33.7729	-93.6833
Washington	CA	39.3592	-120.7905
Washington	DC	38.9042	-77.0165
Washington	GA	33.7323	-82.7436
Washington	IA	41.2979	-91.6937
Washington	IL	40.7064	-89.4335
Washington	IN	38.6582	-87.1604
Washington	KS	39.8158	-97.0484
Washington	LA	30.6156	-92.0599
Washington	MO	38.5519	-91.0155
Washington	NC	35.558	-77.0542
Washington	NE	41.3976	-96.2075
Washington	NJ	40.7585	-74.9832
Washington	OK	35.0547	-97.4907
Washington	PA	40.1742	-80.2468
Washington	UT	37.1267	-113.4878
Washington	VA	38.7117	-78.16
Washington	WV	39.2452	-81.6588
Washington Boro	PA	40.0066	-76.469
Washington Court House	OH	39.5379	-83.4278
Washington Crossing	NJ	40.2962	-74.8603
Washington Grove	MD	39.1407	-77.1745
Washington Heights	NY	41.4743	-74.4115
Washington Mills	NY	43.0479	-75.281
Washington Park	AZ	34.4004	-111.271
Washington Park	FL	26.1325	-80.1824
Washington Park	IL	38.6285	-90.0926
Washington Park	NC	35.5329	-77.0316
Washington Terrace	UT	41.1683	-111.9782
Washingtonville	NY	41.4285	-74.1586
Washingtonville	OH	40.8963	-80.768
Washingtonville	PA	41.0523	-76.6749
Washita	OK	35.1044	-98.3413
Washoe Valley	NV	39.2923	-119.7768
Washougal	WA	45.5828	-122.3464
Washta	IA	42.5756	-95.7201
Washtucna	WA	46.7539	-118.3105
Wasilla	AK	61.5811	-149.4608
Waskom	TX	32.4766	-94.0646
Wasola	MO	36.7782	-92.5675
Wassaic	NY	41.8065	-73.5593
Wasta	SD	44.0695	-102.4464
Wataga	IL	41.0252	-90.2754
Watauga	TN	36.3683	-82.292
Watauga	TX	32.8718	-97.2515
Watch Hill	RI	41.3154	-71.8468
Watchtower	NY	41.637	-74.2626
Watchung	NJ	40.6428	-74.4362
Water Mill	NY	40.9224	-72.3507
Water Valley	KY	36.5687	-88.81
Water Valley	MS	34.162	-89.6301
Waterbury	CT	41.5585	-73.0367
Waterbury	NE	42.4572	-96.7356
Waterbury	VT	44.3364	-72.7491
Waterbury Center	VT	44.378	-72.7208
Waterflow	NM	36.7554	-108.4695
Waterford	CA	37.6427	-120.7542
Waterford	CT	41.3463	-72.1293
Waterford	MS	34.6494	-89.4575
Waterford	NY	42.7921	-73.6788
Waterford	OH	39.5387	-81.6442
Waterford	PA	41.9452	-79.9851
Waterford	VA	39.1852	-77.6119
Waterford	WI	42.7644	-88.2167
Watergate	FL	26.3359	-80.2127
Waterloo	AL	34.9172	-88.0644
Waterloo	CA	38.0365	-121.1846
Waterloo	IA	42.4923	-92.3519
Waterloo	IL	38.3412	-90.1527
Waterloo	IN	41.4374	-85.0517
Waterloo	NE	41.2868	-96.288
Waterloo	NY	42.9046	-76.859
Waterloo	OR	44.4947	-122.8243
Waterloo	SC	34.3562	-82.0572
Waterloo	WI	43.1835	-88.99
Waterman	IL	41.7656	-88.7631
Waterproof	LA	31.8072	-91.3861
Watersmeet	MI	46.2953	-89.2061
Watertown	CT	41.6012	-73.1215
Watertown	FL	30.1859	-82.6024
Watertown	MA	42.3695	-71.1779
Watertown	MN	44.9602	-93.8439
Watertown	NY	43.9733	-75.91
Watertown	SD	44.9092	-97.1557
Watertown	TN	36.1007	-86.1394
Watertown	WI	43.1894	-88.7289
Waterview	MD	38.2487	-75.9
Waterville	IA	43.2077	-91.2966
Waterville	KS	39.6917	-96.7468
Waterville	ME	44.5453	-69.6614
Waterville	MN	44.2219	-93.5726
Waterville	NY	42.9306	-75.3802
Waterville	OH	41.502	-83.7369
Waterville	WA	47.648	-120.0707
Watervliet	MI	42.1876	-86.2586
Watervliet	NY	42.7249	-73.707
Watford	ND	47.8015	-103.2667
Watha	NC	34.6512	-77.9576
Wathena	KS	39.7611	-94.9275
Watkins	CO	39.6984	-104.5772
Watkins	IA	41.8931	-91.985
Watkins	MN	45.3158	-94.412
Watkins Glen	NY	42.3805	-76.867
Watkinsville	GA	33.8597	-83.4048
Watonga	OK	35.8475	-98.4027
Watova	OK	36.6197	-95.6604
Watrous	NM	35.7892	-104.9825
Watseka	IL	40.7751	-87.7304
Watsessing	NJ	40.7866	-74.2012
Watson	AR	33.8937	-91.2571
Watson	IL	39.0261	-88.5686
Watson	LA	30.5749	-90.9508
Watson	MN	45.0101	-95.7998
Watson	MO	40.4799	-95.6235
Watsontown	PA	41.0853	-76.8649
Watsonville	CA	36.9236	-121.7724
Watterson Park	KY	38.1953	-85.6822
Watts	OK	36.1065	-94.5739
Watts Mills	SC	34.5162	-81.9855
Wattsburg	PA	42.0027	-79.8048
Wattsville	VA	37.9291	-75.4925
Waubay	SD	45.3345	-97.3055
Waubeka	WI	43.4702	-87.9935
Waubun	MN	47.1839	-95.9401
Wauchula	FL	27.5469	-81.8101
Waucoma	IA	43.0556	-92.0345
Wauconda	IL	42.277	-88.1353
Wauhillau	OK	35.861	-94.7595
Waukau	WI	43.9845	-88.7721
Waukee	IA	41.5905	-93.8828
Waukeenah	FL	30.3955	-83.9755
Waukegan	IL	42.3694	-87.8709
Waukena	CA	36.1391	-119.511
Waukesha	WI	43.0091	-88.2451
Waukomis	OK	36.2861	-97.9027
Waukon	IA	43.2685	-91.4785
Waumandee	WI	44.3023	-91.7052
Wauna	WA	47.3831	-122.6694
Waunakee	WI	43.1829	-89.4453
Wauneta	NE	40.4164	-101.3766
Waupaca	WI	44.35	-89.07
Waupun	WI	43.6315	-88.7375
Wauregan	CT	41.7505	-71.9149
Waurika	OK	34.1837	-98.0263
Wausa	NE	42.4978	-97.5393
Wausau	FL	30.6334	-85.5873
Wausau	WI	44.9618	-89.6465
Wausaukee	WI	45.3782	-87.9548
Wauseon	OH	41.5534	-84.1401
Wautec	CA	41.3543	-123.8623
Wautoma	WI	44.0674	-89.2911
Wauwatosa	WI	43.0632	-88.0356
Wauzeka	WI	43.0859	-90.8989
Waveland	IN	39.8776	-87.0455
Waveland	MS	30.2954	-89.3937
Waverly	AL	32.7301	-85.571
Waverly	FL	27.9853	-81.6253
Waverly	GA	31.1098	-81.7276
Waverly	IA	42.722	-92.4695
Waverly	IL	39.5926	-89.9528
Waverly	IN	39.552	-86.2627
Waverly	KS	38.3958	-95.6051
Waverly	KY	37.7097	-87.8151
Waverly	MI	42.7384	-84.634
Waverly	MN	45.0637	-93.9666
Waverly	MO	39.207	-93.5181
Waverly	NE	40.9117	-96.5338
Waverly	NY	42.0127	-76.54
Waverly	OH	39.126	-82.9837
Waverly	PA	41.5276	-75.703
Waverly	SD	44.9987	-96.9741
Waverly	TN	36.0939	-87.7847
Waverly	VA	37.034	-77.0956
Waverly	WA	47.3381	-117.2312
Waverly	WV	39.3327	-81.3813
Waverly Hall	GA	32.6829	-84.7283
Waves	NC	35.5659	-75.4655
Wawaka	IN	41.4599	-85.4835
Wawona	CA	37.5447	-119.6387
Waxahachie	TX	32.4025	-96.8445
Waxhaw	NC	34.9375	-80.74
Waycross	GA	31.211	-82.3577
Wayland	IA	41.1483	-91.6575
Wayland	KY	37.4559	-82.8026
Wayland	MI	42.6731	-85.6417
Wayland	MO	40.3963	-91.5754
Wayland	NY	42.5628	-77.5959
Waymart	PA	41.5864	-75.4037
Wayne	IL	41.9473	-88.2532
Wayne	MI	42.2769	-83.3881
Wayne	NE	42.2375	-97.0089
Wayne	OH	41.301	-83.4717
Wayne	OK	34.9169	-97.3165
Wayne	PA	40.0396	-75.3927
Wayne	WV	38.2298	-82.4416
Wayne Heights	PA	39.7455	-77.5436
Wayne Lakes	OH	40.0217	-84.6632
Waynesboro	GA	33.0913	-82.0143
Waynesboro	MS	31.6776	-88.6338
Waynesboro	PA	39.7524	-77.5823
Waynesboro	TN	35.3235	-87.7593
Waynesboro	VA	38.0672	-78.9014
Waynesburg	OH	40.6681	-81.2599
Waynesburg	PA	39.8983	-80.1855
Waynesfield	OH	40.6025	-83.9739
Waynesville	GA	31.2272	-81.7836
Waynesville	IL	40.2413	-89.1245
Waynesville	IN	39.1129	-85.891
Waynesville	MO	37.8194	-92.2193
Waynesville	NC	35.4856	-82.9993
Waynesville	OH	39.5319	-84.0909
Waynetown	IN	40.088	-87.0655
Waynoka	OK	36.583	-98.879
Wayside	KS	37.1264	-95.8702
Wayton	AR	35.9194	-93.2596
Wayzata	MN	44.97	-93.5182
Weatherby	MO	39.9093	-94.2422
Weatherby Lake	MO	39.2344	-94.6961
Weatherford	OK	35.539	-98.685
Weatherford	TX	32.7532	-97.7719
Weatherly	PA	40.942	-75.8209
Weatogue	CT	41.8472	-72.8298
Weaubleau	MO	37.8912	-93.5395
Weaver	AL	33.7591	-85.8094
Weaverville	CA	40.7407	-122.929
Weaverville	NC	35.6993	-82.5557
Webb	AL	31.2572	-85.2896
Webb	IA	42.9498	-95.0129
Webb	MO	37.1411	-94.4676
Webb	MS	33.9477	-90.3463
Webb	OK	36.8083	-96.7133
Webber	KS	39.9344	-98.0351
Webbers Falls	OK	35.517	-95.1642
Webberville	MI	42.6609	-84.189
Webberville	TX	30.2261	-97.4996
Weber	VA	36.6237	-82.5634
Webster	FL	28.6048	-82.0507
Webster	IA	42.4624	-93.8182
Webster	IN	39.9013	-84.9428
Webster	MA	42.0463	-71.8745
Webster	NC	35.35	-83.219
Webster	NY	43.2164	-77.4219
Webster	PA	40.1924	-79.8507
Webster	SD	45.3366	-97.5218
Webster	TX	29.5321	-95.1165
Webster	WI	45.8798	-92.3628
Webster County	GA	32.0467	-84.5538
Webster Groves	MO	38.5866	-90.3544
Websters Crossing	NY	42.6661	-77.6368
Websterville	VT	44.1573	-72.4776
Wedderburn	OR	42.4342	-124.4201
Weddington	NC	35.0221	-80.7354
Wedgefield	FL	28.486	-81.0818
Wedgefield	SC	33.8809	-80.5159
Wedgewood	MI	44.1943	-85.4898
Wedowee	AL	33.308	-85.4865
Wedron	IL	41.4383	-88.7749
Weed	CA	41.4121	-122.381
Weed	NM	32.7969	-105.5309
Weedpatch	CA	35.2359	-118.9096
Weedsport	NY	43.0481	-76.5636
Weedville	PA	41.2758	-78.4902
Weekapaug	RI	41.3374	-71.7619
Weeki Wachee Gardens	FL	28.5373	-82.6231
Weeksville	MT	47.5309	-115.0082
Weems	VA	37.6547	-76.4546
Weeping Water	NE	40.8691	-96.1405
Weidman	MI	43.7041	-84.978
Weigelstown	PA	39.9852	-76.8307
Weimar	TX	29.7001	-96.7773
Weiner	AR	35.6197	-90.9053
Weinert	TX	33.3234	-99.6737
Weingarten	MO	37.8894	-90.2173
Weippe	ID	46.3783	-115.9388
Weir	KS	37.3096	-94.7745
Weir	MS	33.2613	-89.2953
Weir	TX	30.6767	-97.5911
Weirton	WV	40.4063	-80.5656
Weiser	ID	44.2547	-116.9689
Weissport	PA	40.829	-75.7009
Weissport East	PA	40.8369	-75.6864
Weitchpec	CA	41.1946	-123.6888
Wekiwa Springs	FL	28.6996	-81.4248
Welaka	FL	29.4852	-81.661
Welby	CO	39.8402	-104.9655
Welch	OK	36.8744	-95.0944
Welch	TX	32.9336	-102.1232
Welch	WV	37.4281	-81.5915
Welcome	LA	30.0443	-90.8835
Welcome	MN	43.6662	-94.6073
Welcome	NC	35.9066	-80.2548
Welcome	SC	34.8143	-82.4718
Welda	KS	38.1722	-95.2916
Weldon	AR	35.448	-91.2316
Weldon	CA	35.6441	-118.3091
Weldon	IA	40.8973	-93.735
Weldon	IL	40.1216	-88.7497
Weldon	NC	36.424	-77.613
Weldon Spring	MO	38.7094	-90.6525
Weldon Spring Heights	MO	38.7043	-90.6853
Weldona	CO	40.3484	-103.9694
Weleetka	OK	35.3403	-96.136
Wellersburg	PA	39.7306	-78.848
Wellesley	MA	42.3059	-71.2829
Wellfleet	NE	40.7539	-100.7318
Wellford	SC	34.958	-82.0953
Welling	OK	35.8811	-94.8703
Wellington	CO	40.7007	-105.0057
Wellington	FL	26.649	-80.2672
Wellington	IL	40.5411	-87.6799
Wellington	KS	37.2781	-97.4067
Wellington	KY	38.2166	-85.6703
Wellington	MO	39.1424	-93.9863
Wellington	OH	41.1523	-82.2263
Wellington	TX	34.8538	-100.214
Wellington	UT	39.5359	-110.7344
Wellman	IA	41.4692	-91.8352
Wellman	TX	33.047	-102.4274
Wells	KS	39.1391	-97.5512
Wells	MN	43.7432	-93.7329
Wells	NV	41.1132	-114.9535
Wells	NY	43.3917	-74.3
Wells	TX	31.4916	-94.9473
Wells	VT	43.4187	-73.2123
Wells Branch	TX	30.4435	-97.68
Wells Bridge	NY	42.3711	-75.2432
Wells River	VT	44.1565	-72.068
Wells Tannery	PA	40.0898	-78.165
Wellsboro	IN	41.4948	-86.7645
Wellsboro	PA	41.7455	-77.3037
Wellsburg	IA	42.4339	-92.9266
Wellsburg	NY	42.0133	-76.73
Wellsburg	WV	40.2809	-80.6106
Wellston	MI	44.2227	-85.9681
Wellston	MO	38.675	-90.294
Wellston	OH	39.1174	-82.5376
Wellston	OK	35.6839	-97.0634
Wellsville	KS	38.7177	-95.0779
Wellsville	MO	39.0732	-91.5689
Wellsville	NY	42.1207	-77.9457
Wellsville	OH	40.6039	-80.6557
Wellsville	PA	40.0513	-76.9407
Wellsville	UT	41.6234	-111.9421
Wellton	AZ	32.6401	-114.2152
Wellton Hills	AZ	32.6232	-114.1452
Welsh	LA	30.2356	-92.8124
Welton	IA	41.9079	-90.5969
Welty	OK	35.6272	-96.4172
Wenatchee	WA	47.436	-120.3293
Wendell	ID	42.7747	-114.703
Wendell	MN	46.0359	-96.1008
Wendell	NC	35.7682	-78.3641
Wenden	AZ	33.8325	-113.5432
Wendover	UT	40.724	-114.0251
Wenona	GA	31.9109	-83.7511
Wenona	IL	41.0487	-89.0523
Wenonah	IL	39.32	-89.288
Wenonah	NJ	39.792	-75.1482
Wentworth	MO	36.9932	-94.0755
Wentworth	NC	36.4012	-79.7569
Wentworth	SD	43.9969	-96.9645
Wentzville	MO	38.8165	-90.8708
Weogufka	AL	33.0217	-86.3091
Weott	CA	40.3228	-123.9206
Wernersville	PA	40.3304	-76.0827
Wescosville	PA	40.5614	-75.55
Weskan	KS	38.8653	-101.9681
Weslaco	TX	26.1605	-97.9877
Wesley	AR	36.0325	-93.9186
Wesley	IA	43.0891	-93.9929
Wesley Chapel	FL	28.2052	-82.3171
Wesley Chapel	NC	35.0058	-80.6934
Wesley Hills	NY	41.1576	-74.079
Wesleyville	PA	42.1369	-80.0123
Wessington	SD	44.4551	-98.6968
Wessington Springs	SD	44.0805	-98.5712
Wesson	MS	31.6999	-90.395
West	IL	37.996	-88.9489
West	MS	33.1978	-89.7821
West	TX	31.8031	-97.0946
West Alexander	PA	40.107	-80.5092
West Alexandria	OH	39.7451	-84.5361
West Allis	WI	43.0072	-88.029
West Alto Bonito	TX	26.3143	-98.6632
West Alton	MO	38.8629	-90.2039
West Amana	IA	41.8085	-91.9655
West Athens	CA	33.9235	-118.3033
West Babylon	NY	40.7124	-73.3597
West Baden Springs	IN	38.5682	-86.6123
West Baraboo	WI	43.4782	-89.7741
West Bay Shore	NY	40.7017	-73.2601
West Belmar	NJ	40.1707	-74.0376
West Bend	IA	42.96	-94.4457
West Bend	WI	43.4175	-88.1817
West Berlin	NJ	39.8097	-74.9413
West Bishop	CA	37.3628	-118.475
West Blocton	AL	33.1182	-87.1252
West Bountiful	UT	40.9013	-111.9085
West Bradenton	FL	27.501	-82.6142
West Branch	IA	41.6662	-91.3442
West Branch	MI	44.2738	-84.2366
West Brattleboro	VT	42.8565	-72.6004
West Brookfield	MA	42.2419	-72.1469
West Brooklyn	IL	41.6935	-89.1475
West Brow	GA	34.9148	-85.4186
West Brownsville	PA	40.0315	-79.8917
West Brule	SD	44.0727	-99.6384
West Buechel	KY	38.1942	-85.6676
West Burke	VT	44.6438	-71.9793
West Burlington	IA	40.8216	-91.1755
West Canaveral Groves	FL	28.3927	-80.8492
West Canton	NC	35.5384	-82.8671
West Cape May	NJ	38.9422	-74.939
West Carrollton	OH	39.6697	-84.2555
West Carson	CA	33.8231	-118.2937
West Carthage	NY	43.9736	-75.6216
West Charlotte	VT	44.3073	-73.2573
West Chatham	MA	41.681	-69.9926
West Chazy	NY	44.8178	-73.5117
West Chester	IA	41.34	-91.8169
West Chester	PA	39.9599	-75.6054
West Chicago	IL	41.8945	-88.2211
West Clarkston-Highland	WA	46.4025	-117.0645
West College Corner	IN	39.5694	-84.819
West Columbia	SC	33.9901	-81.0994
West Columbia	TX	29.1419	-95.6495
West Concord	MA	42.4519	-71.4032
West Concord	MN	44.1528	-92.9
West Conshohocken	PA	40.0703	-75.3188
West Cornwall	CT	41.8642	-73.3608
West Covina	CA	34.0559	-117.9099
West Crossett	AR	33.148	-92.017
West Danby	NY	42.3245	-76.5334
West DeLand	FL	29.0162	-81.3344
West Decatur	PA	40.9291	-78.2817
West Dennis	MA	41.6667	-70.1659
West Denton	MD	38.8896	-75.8388
West Des Moines	IA	41.5499	-93.7814
West Dummerston	VT	42.9298	-72.6128
West Dunbar	WV	38.3721	-81.7558
West Dundee	IL	42.1106	-88.3437
West Easton	PA	40.6784	-75.2361
West Elizabeth	PA	40.2706	-79.8962
West Elkton	OH	39.5881	-84.5598
West Elmira	NY	42.0877	-76.8433
West End	NY	42.4763	-75.0924
West End-Cobb	AL	33.6515	-85.8766
West Fairview	PA	40.2787	-76.9208
West Falls	PA	41.4517	-75.864
West Falls Church	VA	38.8656	-77.1877
West Falmouth	MA	41.6015	-70.6393
West Fargo	ND	46.8564	-96.9048
West Farmington	OH	41.391	-80.974
West Fork	AR	35.9349	-94.1811
West Frankfort	IL	37.8995	-88.9308
West Freehold	NJ	40.2309	-74.2941
West Glacier	MT	48.4944	-113.9919
West Glendive	MT	47.1061	-104.7533
West Glens Falls	NY	43.3047	-73.6959
West Goshen	CA	36.3492	-119.4574
West Grove	PA	39.8202	-75.8285
West Hamburg	PA	40.5518	-76.0049
West Hamlin	WV	38.2849	-82.1978
West Hammond	NM	36.682	-108.0438
West Hampton Dunes	NY	40.7788	-72.7067
West Harrison	IN	39.2578	-84.8223
West Hartford	CT	41.7666	-72.7549
West Hattiesburg	MS	31.31	-89.3772
West Haven	CT	41.2721	-72.9675
West Haven	UT	41.2091	-112.0536
West Haven-Sylvan	OR	45.5164	-122.7654
West Haverstraw	NY	41.2063	-73.9868
West Havre	MT	48.547	-109.731
West Hazleton	PA	40.9743	-76.0254
West Hempstead	NY	40.6958	-73.6505
West Hill	OH	41.23	-80.527
West Hills	NY	40.8199	-73.4339
West Hills	PA	40.8429	-79.5441
West Hollywood	CA	34.0883	-118.3718
West Homestead	PA	40.3938	-79.9102
West Hurley	NY	42.0084	-74.1094
West Ishpeming	MI	46.4884	-87.7171
West Islip	NY	40.7029	-73.2955
West Jefferson	AL	33.6734	-87.0406
West Jefferson	NC	36.3831	-81.4896
West Jefferson	OH	39.9494	-83.3084
West Jordan	UT	40.6027	-112.0013
West Kennebunk	ME	43.4142	-70.581
West Kill	NY	42.2159	-74.3899
West Kittanning	PA	40.8127	-79.5312
West Kootenai	MT	48.9632	-115.2193
West Lafayette	IN	40.4437	-86.9236
West Lafayette	OH	40.276	-81.7517
West Lake Hills	TX	30.2916	-97.8142
West Laurel	MD	39.1157	-76.8923
West Lawn	PA	40.3289	-75.9938
West Lealman	FL	27.8199	-82.7389
West Lebanon	IN	40.2724	-87.3862
West Leechburg	PA	40.6335	-79.619
West Leipsic	OH	41.1053	-84.0012
West Liberty	IA	41.573	-91.2626
West Liberty	IL	38.8524	-88.0852
West Liberty	KY	37.918	-83.2674
West Liberty	OH	40.2568	-83.7584
West Liberty	PA	41.0093	-80.0666
West Liberty	WV	40.1644	-80.5971
West Line	MO	38.6357	-94.587
West Linn	OR	45.3666	-122.6389
West Little River	FL	25.8569	-80.237
West Livingston	TX	30.7014	-95.0203
West Loch Estate	HI	21.3613	-158.0245
West Logan	OH	39.538	-82.4291
West Logan	WV	37.8679	-81.9906
West Long Branch	NJ	40.2879	-74.02
West Louisville	KY	37.6986	-87.2863
West Manchester	OH	39.9033	-84.6263
West Mansfield	OH	40.4014	-83.544
West Marion	NC	35.6524	-82.019
West Mayfield	PA	40.7802	-80.3387
West Melbourne	FL	28.0504	-80.6583
West Memphis	AR	35.1496	-90.1993
West Menlo Park	CA	37.4338	-122.2034
West Miami	FL	25.7578	-80.2969
West Middlesex	PA	41.1742	-80.4555
West Middleton	IN	40.4412	-86.2149
West Middletown	PA	40.2432	-80.4253
West Mifflin	PA	40.3577	-79.9054
West Milford	WV	39.2044	-80.4034
West Millgrove	OH	41.2427	-83.4914
West Milton	OH	39.9591	-84.3262
West Milton	PA	41.0183	-76.8766
West Milwaukee	WI	43.0124	-87.971
West Mineral	KS	37.2839	-94.9268
West Modesto	CA	37.6175	-121.0328
West Monroe	LA	32.5123	-92.1511
West Monroe	MI	41.914	-83.4316
West Mountain	CT	41.3001	-73.5423
West Mountain	UT	40.0518	-111.7834
West Myerstown	PA	40.3698	-76.3198
West Nanticoke	PA	41.22	-76.0091
West New York	NJ	40.786	-74.0095
West Newton	PA	40.2072	-79.7712
West Nyack	NY	41.0911	-73.9688
West Ocean	MD	38.3473	-75.1112
West Odessa	TX	31.8382	-102.5001
West Okoboji	IA	43.3477	-95.1664
West Orange	TX	30.0791	-93.7598
West Palm Beach	FL	26.7451	-80.127
West Park	CA	36.7055	-119.8515
West Park	FL	25.9787	-80.181
West Park	NJ	39.4403	-75.2637
West Pasco	WA	46.2543	-119.1826
West Pawlet	VT	43.3544	-73.2476
West Peavine	OK	35.9115	-94.6528
West Pelzer	SC	34.6449	-82.4748
West Pensacola	FL	30.4267	-87.2681
West Peoria	IL	40.697	-89.6399
West Perrine	FL	25.6061	-80.3639
West Pittsburg	PA	40.9309	-80.3622
West Pittston	PA	41.3296	-75.8
West Plains	MO	36.7374	-91.868
West Pleasant View	CO	39.7319	-105.1784
West Pocomoke	MD	38.0965	-75.5792
West Point	AL	34.2387	-86.964
West Point	AR	35.2033	-91.6099
West Point	CA	38.4068	-120.5426
West Point	GA	32.8985	-85.1415
West Point	IA	40.7145	-91.4528
West Point	IL	40.2556	-91.1833
West Point	IN	40.3474	-87.0418
West Point	KY	37.9848	-85.9549
West Point	MS	33.6062	-88.6576
West Point	NE	41.8377	-96.7059
West Point	NY	41.3607	-74.0197
West Point	UT	41.1217	-112.0982
West Point	VA	37.5523	-76.8018
West Portsmouth	OH	38.7666	-83.0364
West Puente Valley	CA	34.0523	-117.9667
West Rancho Dominguez	CA	33.9043	-118.2678
West Reading	PA	40.3338	-75.9469
West Richland	WA	46.3138	-119.3878
West Roy Lake	MN	47.3115	-95.5954
West Rushville	OH	39.7644	-82.4498
West Rutland	VT	43.5967	-73.043
West Sacramento	CA	38.5544	-121.5487
West Salem	IL	38.5201	-88.0093
West Salem	OH	40.9698	-82.1079
West Salem	WI	43.8985	-91.0875
West Samoset	FL	27.4704	-82.5553
West Sand Lake	NY	42.6382	-73.5954
West Sayville	NY	40.7297	-73.1052
West Scio	OR	44.7098	-122.8812
West Seneca	NY	42.8378	-78.7512
West Sharyland	TX	26.2719	-98.3404
West Siloam Springs	OK	36.176	-94.5988
West Simsbury	CT	41.8757	-72.8451
West Slope	OR	45.4962	-122.773
West Springfield	MA	42.1255	-72.6497
West Springfield	VA	38.7752	-77.2247
West St. Paul	MN	44.9024	-93.0853
West Stewartstown	NH	44.9906	-71.5302
West Sullivan	MO	38.192	-91.1917
West Sunbury	PA	41.0061	-79.8965
West Swanzey	NH	42.8706	-72.3224
West Tawakoni	TX	32.8996	-96.0359
West Terre Haute	IN	39.4638	-87.4506
West Union	IA	42.9589	-91.813
West Union	IL	39.2137	-87.6666
West Union	MN	45.8044	-95.0825
West Union	OH	38.7917	-83.5441
West Union	SC	34.756	-83.0441
West Union	WV	39.2968	-80.776
West Unity	OH	41.589	-84.4303
West University Place	TX	29.7154	-95.4316
West Valley	NY	42.4025	-78.6061
West Valley	UT	40.6885	-112.0118
West Van Lear	KY	37.7821	-82.7872
West Vero Corridor	FL	27.635	-80.4828
West View	PA	40.5182	-80.0333
West Wareham	MA	41.7917	-70.7579
West Warren	MA	42.2193	-72.2312
West Waynesburg	PA	39.9001	-80.2006
West Wendover	NV	40.7403	-114.0786
West Whittier-Los Nietos	CA	33.976	-118.0689
West Wildwood	NJ	39.0006	-74.8236
West Wilmerding	PA	40.397	-79.8218
West Winfield	NY	42.8838	-75.1914
West Wood	UT	39.6052	-110.8424
West Woodstock	VT	43.6104	-72.5525
West Wyoming	PA	41.3216	-75.8578
West Wyomissing	PA	40.3222	-75.9951
West Yarmouth	MA	41.6472	-70.25
West Yellowstone	MT	44.6622	-111.107
West York	IL	39.1688	-87.673
West York	PA	39.9534	-76.761
Westboro	MO	40.535	-95.3211
Westboro	WI	45.3608	-90.2934
Westborough	MA	42.2674	-71.6175
Westbrook	ME	43.7079	-70.3526
Westbrook	MN	44.0422	-95.4375
Westbrook	TX	32.3571	-101.0133
Westbrook Center	CT	41.2814	-72.4423
Westbury	NY	40.7599	-73.5892
Westby	MT	48.8705	-104.0571
Westby	WI	43.6529	-90.8582
Westchase	FL	28.0565	-82.6083
Westchester	FL	25.7454	-80.3535
Westchester	IL	41.8492	-87.8906
Westcliffe	CO	38.1342	-105.4653
Westcreek	CO	39.1489	-105.1623
Westdale	TX	27.9657	-97.9937
Westerly	RI	41.3733	-71.8068
Western	NE	40.3931	-97.1984
Western Grove	AR	36.1011	-92.9546
Western Lake	TX	32.6212	-97.8167
Western Springs	IL	41.8023	-87.9006
Westernport	MD	39.4875	-79.0421
Westernville	NY	43.3054	-75.3855
Westervelt	IL	39.4791	-88.8612
Westerville	NE	41.3962	-99.3818
Westerville	OH	40.1234	-82.9133
Westfield	IA	42.7562	-96.6055
Westfield	IL	39.4555	-87.9964
Westfield	IN	40.036	-86.1522
Westfield	MA	42.1388	-72.7559
Westfield	NJ	40.6516	-74.3434
Westfield	NY	42.3218	-79.5748
Westfield	PA	41.9177	-77.5403
Westfield	WI	43.8852	-89.4925
Westfield Center	OH	41.0283	-81.9315
Westfir	OR	43.7579	-122.5031
Westford	NY	42.6512	-74.8005
Westford	VT	44.6033	-73.016
Westgate	FL	26.6994	-80.0988
Westgate	IA	42.7683	-91.9957
Westhampton	NY	40.8468	-72.6599
Westhampton Beach	NY	40.807	-72.6451
Westhaven-Moonstone	CA	41.0361	-124.0908
Westhope	ND	48.9112	-101.0177
Westlake	CA	34.1367	-118.8174
Westlake	FL	26.7547	-80.3015
Westlake	IL	42.3098	-89.2925
Westlake	LA	30.261	-93.2635
Westlake	OH	41.4495	-81.9302
Westlake	TX	32.9855	-97.2038
Westlake Corner	VA	37.1186	-79.6979
Westland	MI	42.3192	-83.3808
Westland	PA	40.2789	-80.2732
Westley	CA	37.5469	-121.2009
Westmere	NY	42.6882	-73.8735
Westminster	CA	33.7523	-117.9939
Westminster	CO	39.8801	-105.0615
Westminster	LA	30.4076	-91.09
Westminster	MD	39.5797	-77.0084
Westminster	OH	40.701	-83.9751
Westminster	SC	34.6666	-83.0907
Westminster	TX	33.3648	-96.4593
Westminster	VT	43.0785	-72.4543
Westmont	CA	33.9417	-118.3018
Westmont	IL	41.7944	-87.9729
Westmont	NJ	39.9078	-75.0541
Westmont	PA	40.3194	-78.9524
Westmoreland	KS	39.3942	-96.4137
Westmoreland	NY	43.115	-75.4026
Westmoreland	TN	36.5654	-86.244
Westmorland	CA	33.039	-115.6224
Weston	CO	37.1459	-104.8683
Weston	CT	41.2032	-73.3788
Weston	FL	26.1004	-80.4021
Weston	IA	41.3423	-95.7448
Weston	ID	42.0362	-111.9778
Weston	MO	39.4041	-94.8913
Weston	NE	41.1931	-96.742
Weston	NJ	40.5224	-74.5741
Weston	OH	41.346	-83.7946
Weston	OR	45.8147	-118.4255
Weston	PA	40.9426	-76.1401
Weston	TX	33.33	-96.6659
Weston	VT	43.2907	-72.7937
Weston	WI	44.8912	-89.5497
Weston	WV	39.0388	-80.4622
Weston Lakes	TX	29.6573	-95.931
Weston Mills	NY	42.073	-78.3737
Westover	AL	33.3673	-86.534
Westover	PA	40.7411	-78.688
Westover	WV	39.6338	-79.99
Westover Hills	TX	32.7437	-97.4123
Westphalia	IA	41.7194	-95.3938
Westphalia	IN	38.8633	-87.2219
Westphalia	KS	38.1822	-95.4904
Westphalia	MD	38.8401	-76.824
Westphalia	MI	42.931	-84.7979
Westphalia	MO	38.4415	-91.9987
Westpoint	TN	35.1349	-87.5376
Westport	CT	41.1434	-73.3603
Westport	IN	39.1763	-85.575
Westport	KY	38.4918	-85.4721
Westport	MN	45.7145	-95.1679
Westport	NC	35.4973	-80.9769
Westport	NY	44.1831	-73.4326
Westport	OK	36.1934	-96.3371
Westport	OR	46.1304	-123.3714
Westport	SD	45.6478	-98.4981
Westport	WA	46.8918	-124.1198
Westside	CA	36.4042	-120.1343
Westside	IA	42.0757	-95.1014
Westvale	NY	43.0399	-76.2176
Westview	FL	25.8823	-80.242
Westview Circle	WY	42.0616	-105.0676
Westville	FL	30.7711	-85.8381
Westville	IL	40.044	-87.6389
Westville	IN	41.5375	-86.9049
Westville	NJ	39.8707	-75.1299
Westville	OK	35.9897	-94.5747
Westway	TX	31.9601	-106.576
Westwego	LA	29.9054	-90.1435
Westwood	CA	40.3052	-121.0035
Westwood	IA	40.965	-91.6268
Westwood	IN	39.918	-85.4163
Westwood	KS	39.0394	-94.6156
Westwood	KY	38.4788	-82.6809
Westwood	MI	42.303	-85.6287
Westwood	MO	38.6435	-90.4335
Westwood	NJ	40.989	-74.0319
Westwood	PA	40.333	-78.9537
Westwood Colony	SD	45.8929	-97.7814
Westwood Hills	KS	39.0389	-94.6097
Westwood Lakes	FL	25.7247	-80.3693
Westwood Shores	TX	30.9366	-95.3274
Westworth	TX	32.7619	-97.4233
Wet Camp	AZ	33.1412	-111.9017
Wetherington	OH	39.3633	-84.3767
Wethersfield	CT	41.7025	-72.6693
Wetmore	KS	39.6356	-95.8114
Wetonka	SD	45.6242	-98.7717
Wetumka	OK	35.2419	-96.2368
Wetumpka	AL	32.5404	-86.207
Wever	IA	40.7057	-91.2281
Wewahitchka	FL	30.1262	-85.1907
Weweantic	MA	41.7476	-70.74
Wewoka	OK	35.1441	-96.4968
Weyauwega	WI	44.3236	-88.9331
Weyerhaeuser	WI	45.4256	-91.4152
Weyers Cave	VA	38.2801	-78.9142
Weymouth	MA	42.2073	-70.9437
Whalan	MN	43.7332	-91.925
Whale Pass	AK	56.0821	-133.0675
Whaleyville	MD	38.387	-75.2975
Wharton	NJ	40.8971	-74.5745
Wharton	OH	40.8613	-83.4648
Wharton	TX	29.3176	-96.1023
What Cheer	IA	41.4003	-92.3571
Whatley	AL	31.6463	-87.7108
Wheat Ridge	CO	39.7727	-105.1048
Wheatcroft	KY	37.4893	-87.8612
Wheatfield	IN	41.1911	-87.0531
Wheatfields	AZ	33.4709	-110.8161
Wheatland	CA	39.0312	-121.39
Wheatland	IA	41.8331	-90.838
Wheatland	IN	38.6632	-87.3063
Wheatland	MO	37.941	-93.3975
Wheatland	MT	45.9624	-111.577
Wheatland	ND	46.9049	-97.3455
Wheatland	PA	41.1969	-80.4958
Wheatland	WY	42.0517	-104.9595
Wheatley	AR	34.9212	-91.1063
Wheatley Heights	NY	40.7624	-73.3706
Wheaton	IL	41.8568	-88.1081
Wheaton	KS	39.5022	-96.3186
Wheaton	MD	39.0495	-77.0582
Wheaton	MN	45.8059	-96.498
Wheaton	MO	36.7616	-94.057
Wheeler	IL	39.043	-88.3188
Wheeler	IN	41.5105	-87.1712
Wheeler	MS	34.5837	-88.6025
Wheeler	OR	45.6873	-123.8871
Wheeler	TX	35.4411	-100.2752
Wheeler	WA	47.1349	-119.176
Wheeler	WI	45.0438	-91.8993
Wheeler AFB	HI	21.4755	-158.0352
Wheelersburg	OH	38.7415	-82.8455
Wheeling	IL	42.1296	-87.9215
Wheeling	MO	39.7861	-93.386
Wheeling	WV	40.0738	-80.696
Wheelwright	KY	37.3392	-82.7186
Whelen Springs	AR	33.8331	-93.126
Whetstone	AZ	31.7189	-110.292
Whidbey Island Station	WA	48.3492	-122.6539
Whigham	GA	30.8839	-84.3274
Whipholt	MN	47.0405	-94.3854
Whippany	NJ	40.8233	-74.4187
Whippoorwill	OK	36.912	-96.1277
Whiskey Creek	FL	26.5711	-81.8886
Whispering Pines	AZ	34.3727	-111.2812
Whispering Pines	NC	35.2482	-79.3719
Whitaker	PA	40.4005	-79.8854
Whitakers	NC	36.1057	-77.713
White	FL	27.3722	-80.3404
White	GA	34.2822	-84.748
White	IL	39.0706	-89.7697
White	KS	38.7933	-96.735
White	OR	42.4317	-122.8322
White	SD	44.4359	-96.646
White Bear Lake	MN	45.0652	-93.0129
White Bird	ID	45.7627	-116.3004
White Bluff	TN	36.1009	-87.2119
White Branch	MO	38.2306	-93.3535
White Castle	LA	30.1617	-91.1485
White Center	WA	47.5092	-122.3481
White City metro	UT	40.5687	-111.8626
White Clay	NE	42.997	-102.555
White Cliffs	NM	35.549	-108.6643
White Cloud	KS	39.9743	-95.299
White Cloud	MI	43.5575	-85.7743
White Deer	TX	35.4334	-101.1758
White Eagle	OK	36.6267	-97.0812
White Earth	MN	47.1014	-95.8573
White Earth	ND	48.3799	-102.7718
White Hall	AL	32.2974	-86.7158
White Hall	AR	34.2752	-92.1006
White Hall	IL	39.4386	-90.4011
White Hall	WV	39.4218	-80.1857
White Haven	MT	48.3478	-115.516
White Haven	PA	41.0597	-75.7869
White Heath	IL	40.0868	-88.5116
White Hills	AZ	35.7242	-114.4004
White Horse	NJ	40.1918	-74.7014
White Horse	SD	43.3101	-100.5977
White House	TN	36.4649	-86.6685
White House Station	NJ	40.6207	-74.7735
White Island Shores	MA	41.7978	-70.6372
White Knoll	SC	33.888	-81.2386
White Lake	NC	34.6502	-78.4911
White Lake	NY	43.5428	-75.1481
White Lake	SD	43.7283	-98.712
White Lake	WI	45.1597	-88.7634
White Marsh	MD	39.3815	-76.4584
White Meadow Lake	NJ	40.9238	-74.5105
White Mesa	UT	37.4596	-109.46
White Mills	PA	41.5393	-75.1994
White Mountain	AK	64.6824	-163.4128
White Mountain Lake	AZ	34.344	-109.9868
White Oak	MD	39.0442	-76.9873
White Oak	MO	36.33	-90.0276
White Oak	MS	34.6439	-90.3494
White Oak	NC	34.7397	-78.7186
White Oak	OH	39.2106	-84.6062
White Oak	OK	36.6091	-95.2755
White Oak	PA	40.3388	-79.7961
White Oak	TX	32.53	-94.8539
White Pigeon	MI	41.7952	-85.6504
White Pine	MI	46.7401	-89.5813
White Pine	TN	36.1013	-83.2857
White Plains	AL	33.7593	-85.6885
White Plains	GA	33.4803	-83.0363
White Plains	KY	37.1694	-87.3789
White Plains	NC	36.4438	-80.649
White Plains	NY	41.0238	-73.751
White River	SD	43.5671	-100.7449
White River Junction	VT	43.65	-72.3292
White Rock	NM	35.8086	-106.2081
White Rock	SD	45.9247	-96.5762
White Rock Colony	SD	45.9106	-96.6359
White Salmon	WA	45.7284	-121.4854
White Sands	NM	32.3804	-106.4791
White Settlement	TX	32.7551	-97.4607
White Shield	ND	47.6602	-101.8436
White Signal	NM	32.5677	-108.349
White Springs	FL	30.3318	-82.7561
White Stone	VA	37.6447	-76.39
White Sulphur Springs	MT	46.5453	-110.9039
White Sulphur Springs	WV	37.7993	-80.3009
White Swan	WA	46.377	-120.7381
White Water	OK	36.5017	-94.7289
Whiteash	IL	37.7838	-88.9307
Whitecone	AZ	35.6047	-110.08
Whiteface	TX	33.5996	-102.6134
Whitefield	NH	44.3713	-71.61
Whitefield	OK	35.2543	-95.2448
Whitefish	MT	48.438	-114.348
Whitefish Bay	WI	43.1131	-87.9005
Whitehall	MI	43.4005	-86.3396
Whitehall	MT	45.871	-112.0976
Whitehall	NY	43.546	-73.4338
Whitehall	OH	39.969	-82.8839
Whitehall	PA	40.3602	-79.9898
Whitehall	WI	44.3605	-91.3378
Whitehaven	MD	38.2698	-75.7947
Whitehawk	CA	39.7206	-120.5536
Whitehorn Cove	OK	35.9949	-95.2873
Whitehorse	SD	45.2746	-100.9012
Whitehouse	OH	41.5216	-83.7958
Whitehouse	TX	32.2217	-95.2207
Whiteland	IN	39.5551	-86.0744
Whitelaw	WI	44.1476	-87.8267
Whiteman AFB	MO	38.7331	-93.5532
Whitemarsh Island	GA	32.0303	-81.0129
Whiteriver	AZ	33.8398	-109.9608
Whiterocks	UT	40.4721	-109.9412
Whites	NM	32.1766	-104.3738
Whites Landing	OH	41.4309	-82.8948
Whitesboro	AL	34.169	-86.0585
Whitesboro	NJ	39.049	-74.8718
Whitesboro	NY	43.124	-75.2967
Whitesboro	OK	34.7047	-94.8735
Whitesboro	TX	33.6596	-96.9037
Whitesburg	GA	33.4921	-84.9143
Whitesburg	KY	37.1178	-82.823
Whiteside	MO	39.184	-91.0155
Whiteside	TN	34.9946	-85.4868
Whitestone	AK	64.1528	-145.9064
Whitestone Logging Camp	AK	58.0583	-135.4093
Whitestown	IN	39.9717	-86.3717
Whitesville	KY	37.6831	-86.8698
Whitesville	VA	37.7816	-75.6637
Whitesville	WV	37.9796	-81.5346
Whitetail	MT	48.8965	-105.1614
Whiteville	NC	34.3305	-78.7014
Whiteville	TN	35.3179	-89.1497
Whitewater	CA	33.9356	-116.6872
Whitewater	IN	39.9448	-84.8311
Whitewater	KS	37.9636	-97.146
Whitewater	MO	37.2368	-89.7978
Whitewater	MT	48.7635	-107.6302
Whitewater	WI	42.8374	-88.7343
Whitewood	SD	44.4618	-103.6381
Whitewright	TX	33.5112	-96.3949
Whitfield	FL	30.8735	-87.0667
Whitfield	PA	40.335	-76.006
Whitharral	TX	33.7392	-102.3278
Whiting	IA	42.1272	-96.1507
Whiting	IN	41.673	-87.484
Whiting	KS	39.5879	-95.6112
Whiting	MO	36.7921	-89.3716
Whiting	WI	44.4901	-89.56
Whiting	WY	42.0089	-104.9711
Whitingham	VT	42.7892	-72.8833
Whitinsville	MA	42.1188	-71.6725
Whitlash	MT	48.9089	-111.2519
Whitley	KY	36.7228	-84.4755
Whitley Gardens	CA	35.6563	-120.5081
Whitlock	TN	36.3669	-88.3618
Whitmer	WV	38.8149	-79.5451
Whitmire	SC	34.5041	-81.6142
Whitmore	CA	40.6125	-121.9359
Whitmore	HI	21.5126	-158.0291
Whitmore Lake	MI	42.4203	-83.7521
Whitney	NE	42.7838	-103.2567
Whitney	NV	36.1008	-115.0379
Whitney	SC	34.9836	-81.9224
Whitney	TX	31.9524	-97.3198
Whitney Point	NY	42.3306	-75.9716
Whitsett	NC	36.0792	-79.5723
Whittemore	IA	43.0633	-94.4252
Whittemore	MI	44.2337	-83.8033
Whitten	IA	42.2645	-93.0106
Whittier	AK	60.7773	-148.6637
Whittier	CA	33.9668	-118.0201
Whittier	NC	35.4347	-83.3548
Whittingham	NJ	40.3267	-74.4455
Whittlesey	WI	45.2206	-90.3232
Whitwell	TN	35.1924	-85.5215
Why	AZ	32.259	-112.7306
Wibaux	MT	46.9866	-104.19
Wichita	KS	37.6906	-97.3458
Wichita Falls	TX	33.9067	-98.5258
Wickenburg	AZ	33.9948	-112.7589
Wickerham Manor-Fisher	PA	40.1771	-79.9079
Wickes	AR	34.2997	-94.3273
Wickett	TX	31.5673	-103.0059
Wickliffe	KY	36.9662	-89.0819
Wickliffe	OH	41.6063	-81.468
Wickliffe	OK	36.3121	-95.1074
Wiconsico	PA	40.5742	-76.6773
Wide Ruins	AZ	35.4174	-109.4996
Widener	AR	35.0235	-90.6819
Wiederkehr	AR	35.4777	-93.7647
Wiggins	CO	40.2284	-104.0721
Wiggins	MS	30.856	-89.139
Wightmans Grove	OH	41.4237	-83.0458
Wikieup	AZ	34.693	-113.5995
Wilber	NE	40.4809	-96.9649
Wilberforce	OH	39.715	-83.8844
Wilbraham	MA	42.1321	-72.4382
Wilbur	WA	47.7581	-118.7119
Wilbur Park	MO	38.5532	-90.3087
Wilburn	AR	35.5088	-91.8884
Wilburton	OK	34.9184	-95.304
Wilburton Number One	PA	40.8128	-76.394
Wilburton Number Two	PA	40.8191	-76.3647
Wilcox	NE	40.3644	-99.1693
Wilcox	PA	41.572	-78.6868
Wild Peach	TX	29.081	-95.6373
Wild Rose	WI	44.1783	-89.2445
Wilder	ID	43.6784	-116.9076
Wilder	KY	39.0413	-84.4815
Wilder	MN	43.8289	-95.2078
Wilder	VT	43.6777	-72.3204
Wilderness Rim	WA	47.447	-121.7686
Wildersville	TN	35.7767	-88.3561
Wildewood	MD	38.3035	-76.5471
Wildomar	CA	33.6173	-117.2583
Wildorado	TX	35.2092	-102.2095
Wildrose	ND	48.63	-103.1837
Wildwood	FL	28.8058	-82.0073
Wildwood	GA	34.9669	-85.4215
Wildwood	IN	41.5929	-85.1895
Wildwood	KY	38.249	-85.5747
Wildwood	MO	38.5771	-90.6678
Wildwood	NJ	38.9875	-74.8182
Wildwood	TN	35.7999	-83.8685
Wildwood	TX	30.5253	-94.4487
Wildwood Crest	NJ	38.9715	-74.8373
Wildwood Lake	TN	35.0882	-84.8477
Wiley	CO	38.1548	-102.7189
Wiley Ford	WV	39.6152	-78.7614
Wilhoit	AZ	34.4082	-112.6156
Wilkerson	CA	37.2773	-118.3916
Wilkes-Barre	PA	41.2466	-75.8757
Wilkesboro	NC	36.1424	-81.1769
Wilkeson	WA	47.1013	-122.0525
Wilkesville	OH	39.0765	-82.3266
Wilkinsburg	PA	40.4442	-79.8733
Wilkinson	IN	39.8855	-85.6081
Wilkinson Heights	SC	33.4919	-80.8285
Wilkshire Hills	OH	40.6396	-81.4322
Willacoochee	GA	31.3351	-83.044
Willamina	OR	45.0786	-123.4849
Willapa	WA	46.6754	-123.6648
Willard	KS	39.0941	-95.9429
Willard	MO	37.293	-93.4171
Willard	NM	34.5949	-106.0323
Willard	OH	41.0519	-82.7235
Willard	UT	41.4032	-112.0425
Willards	MD	38.3924	-75.3494
Willcox	AZ	32.2518	-109.8357
Willernie	MN	45.0537	-92.958
Willey	IA	41.9788	-94.8224
William Paterson University of New Jersey	NJ	40.9458	-74.1982
Williams	AZ	35.2466	-112.1833
Williams	CA	39.1498	-122.139
Williams	IA	42.4892	-93.5412
Williams	IN	38.8133	-86.6513
Williams	MN	48.768	-94.9533
Williams	OR	42.2194	-123.2922
Williams	SC	33.0341	-80.8428
Williams Acres	NM	35.4969	-108.87
Williams Bay	WI	42.5788	-88.5457
Williams Canyon	CA	33.7289	-117.6394
Williams Creek	IN	39.9002	-86.1502
Williamsburg	CO	38.384	-105.171
Williamsburg	FL	28.4013	-81.4478
Williamsburg	IA	41.6689	-92.0132
Williamsburg	IN	39.9511	-84.9972
Williamsburg	KS	38.4811	-95.4675
Williamsburg	KY	36.7387	-84.1657
Williamsburg	NM	33.1159	-107.2945
Williamsburg	OH	39.0581	-84.0483
Williamsburg	PA	40.463	-78.2049
Williamsburg	VA	37.2695	-76.7082
Williamsdale	OH	39.4421	-84.5298
Williamsfield	IL	40.9264	-90.0182
Williamson	AZ	34.7083	-112.5337
Williamson	GA	33.1783	-84.3576
Williamson	IA	41.0882	-93.257
Williamson	IL	38.9845	-89.7625
Williamson	NY	43.2234	-77.1844
Williamson	WV	37.6741	-82.2711
Williamsport	IN	40.2884	-87.2923
Williamsport	MD	39.5973	-77.818
Williamsport	OH	39.5817	-83.1205
Williamsport	PA	41.24	-77.0356
Williamston	MI	42.6833	-84.2836
Williamston	NC	35.8465	-77.0661
Williamston	SC	34.6195	-82.4784
Williamstown	KS	39.0642	-95.3323
Williamstown	KY	38.6398	-84.5725
Williamstown	MA	42.7089	-73.2014
Williamstown	MO	40.2408	-91.7976
Williamstown	NJ	39.6842	-74.9687
Williamstown	PA	40.5809	-76.617
Williamstown	VT	44.1177	-72.5505
Williamstown	WV	39.3983	-81.4546
Williamsville	IL	39.9561	-89.5436
Williamsville	MO	36.9737	-90.5478
Williamsville	NY	42.9582	-78.7395
Williford	AR	36.2518	-91.3605
Willimantic	CT	41.7166	-72.2117
Willington	SC	33.9651	-82.4503
Willis	KS	39.7226	-95.5058
Willis	TX	30.4342	-95.4842
Willis Wharf	VA	37.5179	-75.8069
Willisburg	KY	37.8103	-85.1196
Williston	FL	29.3939	-82.4423
Williston	MD	38.8303	-75.8515
Williston	ND	48.1895	-103.6491
Williston	OH	41.6026	-83.3419
Williston	SC	33.4017	-81.4219
Williston	TN	35.1585	-89.3754
Williston Highlands	FL	29.3336	-82.5357
Williston Park	NY	40.7588	-73.6466
Willisville	AR	33.5161	-93.2937
Willisville	IL	37.9828	-89.5898
Willits	CA	39.405	-123.3489
Willmar	MN	45.121	-95.0587
Willoughby	OH	41.6453	-81.4144
Willoughby Hills	OH	41.5842	-81.433
Willow	AK	61.887	-149.6202
Willow	ND	48.6047	-100.2933
Willow	OK	35.0515	-99.5099
Willow Branch	IN	39.8768	-85.6849
Willow Canyon	AZ	32.3877	-110.7008
Willow Creek	AK	61.8302	-145.1986
Willow Creek	CA	40.9393	-123.6411
Willow Creek	MT	45.8097	-111.6489
Willow Grove	PA	40.1472	-75.1169
Willow Grove	TX	31.5591	-97.2961
Willow Hill	IL	38.9958	-88.0218
Willow Island	NE	40.89	-100.0707
Willow Lake	IL	42.3342	-89.6353
Willow Lake	SD	44.6279	-97.6381
Willow Oak	FL	27.9219	-82.0242
Willow Park	TX	32.7539	-97.6502
Willow River	MN	46.3238	-92.83
Willow Springs	IL	41.7341	-87.884
Willow Springs	MO	36.9867	-91.9615
Willow Street	PA	39.9809	-76.2719
Willow Valley	AZ	34.9277	-114.6266
Willowbrook	CA	33.9208	-118.2369
Willowbrook	IL	41.7673	-87.9421
Willowbrook	KS	38.1012	-97.9919
Willowick	OH	41.6343	-81.4679
Willows	CA	39.5148	-122.1992
Wills Point	TX	32.7095	-96.005
Willsboro	NY	44.3635	-73.3932
Willsboro Point	NY	44.4206	-73.3827
Willshire	OH	40.7464	-84.792
Wilmar	AR	33.6264	-91.9293
Wilmer	TX	32.599	-96.6816
Wilmerding	PA	40.3942	-79.81
Wilmette	IL	42.0773	-87.7286
Wilmington	DE	39.7357	-75.5321
Wilmington	IL	41.3194	-88.1602
Wilmington	MA	42.5646	-71.1645
Wilmington	NC	34.2092	-77.8858
Wilmington	NY	44.3869	-73.8172
Wilmington	OH	39.4291	-83.8162
Wilmington	VT	42.8693	-72.8611
Wilmington Island	GA	31.9997	-80.9752
Wilmington Manor	DE	39.6858	-75.5849
Wilmont	MN	43.7639	-95.8263
Wilmore	KS	37.335	-99.2102
Wilmore	KY	37.8778	-84.6639
Wilmore	PA	40.3873	-78.7172
Wilmot	AR	33.057	-91.5779
Wilmot	OH	40.6552	-81.6346
Wilmot	SD	45.4091	-96.8546
Wilroads Gardens	KS	37.7153	-99.9268
Wilsall	MT	45.9843	-110.6604
Wilsey	KS	38.6357	-96.6765
Wilseyville	CA	38.3765	-120.4868
Wilson	AR	35.566	-90.0418
Wilson	KS	38.8253	-98.4749
Wilson	LA	30.9256	-91.1053
Wilson	MO	36.9236	-89.223
Wilson	NC	35.7315	-77.9308
Wilson	NY	43.3147	-78.8284
Wilson	OH	39.8605	-81.069
Wilson	OK	34.1687	-97.4254
Wilson	PA	40.6844	-75.2417
Wilson	TX	33.3193	-101.7275
Wilson	WI	44.9586	-92.1705
Wilson	WY	43.4752	-110.9145
Wilson Creek	WA	47.423	-119.1177
Wilson's Mills	NC	35.5862	-78.363
Wilson-Conococheague	MD	39.6512	-77.8271
Wilsonia	CA	36.7346	-118.9558
Wilsonville	AL	33.2408	-86.4911
Wilsonville	IL	39.069	-89.8551
Wilsonville	NE	40.1119	-100.1067
Wilsonville	OR	45.3113	-122.7709
Wilton	AL	33.0816	-86.8797
Wilton	AR	33.7387	-94.148
Wilton	CA	38.413	-121.2127
Wilton	IA	41.5891	-91.0255
Wilton	ME	44.5943	-70.2375
Wilton	MN	47.5075	-94.9998
Wilton	ND	47.158	-100.784
Wilton	NH	42.847	-71.736
Wilton	WI	43.8133	-90.5269
Wilton Center	CT	41.1913	-73.4262
Wilton Center	IL	41.3517	-87.9567
Wilton Manors	FL	26.1593	-80.1393
Wimauma	FL	27.6749	-82.3132
Wimberley	TX	29.9848	-98.0906
Wimbledon	ND	47.1691	-98.4586
Wimer	OR	42.5525	-123.1459
Winamac	IN	41.0535	-86.6037
Winburne	PA	40.9627	-78.1494
Winchendon	MA	42.6804	-72.042
Winchester	AR	33.7741	-91.4737
Winchester	CA	33.7146	-117.0774
Winchester	ID	46.2408	-116.6241
Winchester	IL	39.6298	-90.456
Winchester	IN	40.1721	-84.9771
Winchester	KS	39.3227	-95.2692
Winchester	KY	38.0024	-84.1906
Winchester	MA	42.4528	-71.1443
Winchester	MO	38.5897	-90.5261
Winchester	NH	42.7798	-72.3847
Winchester	NV	36.1365	-115.1371
Winchester	OH	38.9435	-83.6541
Winchester	OK	35.7906	-95.9981
Winchester	TN	35.1891	-86.1049
Winchester	VA	39.1739	-78.1764
Winchester	WI	44.1982	-88.6599
Winchester Bay	OR	43.67	-124.1869
Wind Gap	PA	40.849	-75.291
Wind Lake	WI	42.8278	-88.1547
Wind Point	WI	42.7804	-87.7716
Wind Ridge	PA	39.9111	-80.4322
Windber	PA	40.2355	-78.8247
Windcrest	TX	29.5148	-98.3813
Winder	GA	33.9926	-83.7231
Windermere	FL	28.5025	-81.5377
Windfall	IN	40.3618	-85.9583
Windham	MT	47.0781	-110.1387
Windham	NY	42.3141	-74.2487
Windham	OH	41.2394	-81.0395
Winding Cypress	FL	26.0616	-81.6774
Windmill	NM	31.9769	-108.6315
Windom	KS	38.3841	-97.9102
Windom	MN	43.8736	-95.1191
Windom	TX	33.5648	-95.9985
Window Rock	AZ	35.6705	-109.063
Windsor	CA	38.5421	-122.8086
Windsor	CO	40.4783	-104.9151
Windsor	FL	27.7868	-80.414
Windsor	IL	39.4389	-88.5954
Windsor	IN	40.156	-85.2146
Windsor	MO	38.5323	-93.5229
Windsor	NC	35.993	-76.9399
Windsor	NJ	40.2474	-74.5813
Windsor	NY	42.0772	-75.6405
Windsor	PA	39.9163	-76.584
Windsor	SC	33.4809	-81.5137
Windsor	VA	36.8112	-76.7384
Windsor	VT	43.4792	-72.3907
Windsor	WI	43.2457	-89.2815
Windsor Heights	IA	41.6045	-93.7128
Windsor Heights	WV	40.1913	-80.6647
Windsor Locks	CT	41.9278	-72.6516
Windsor Place	MO	38.9343	-92.7031
Windthorst	TX	33.577	-98.4349
Windy Hills	KY	38.2717	-85.6396
Wineglass	MT	45.628	-110.6233
Winesburg	OH	40.6175	-81.6947
Winfall	NC	36.2116	-76.4567
Winfield	AL	33.9347	-87.7913
Winfield	IA	41.1259	-91.4381
Winfield	IL	41.8784	-88.153
Winfield	IN	41.4121	-87.2624
Winfield	KS	37.2428	-96.9797
Winfield	MO	38.9923	-90.7451
Winfield	PA	40.8947	-76.8603
Winfield	TN	36.5632	-84.4463
Winfield	TX	33.1654	-95.1112
Winfield	WV	38.5267	-81.8855
Winfred	SD	43.9988	-97.3616
Wing	ND	47.1423	-100.2823
Wingate	IN	40.1722	-87.0724
Wingate	NC	34.986	-80.4474
Wingate	TX	32.0455	-100.104
Wingdale	NY	41.6355	-73.5699
Winger	MN	47.5363	-95.986
Wingo	KY	36.6414	-88.7411
Winifred	MT	47.5621	-109.3773
Winigan	MO	40.0469	-92.8983
Wink	TX	31.7545	-103.1541
Winkelman	AZ	32.9817	-110.7617
Winlock	WA	46.4907	-122.9342
Winn	MI	43.5187	-84.9011
Winnebago	IL	42.2671	-89.234
Winnebago	MN	43.7649	-94.1706
Winnebago	NE	42.2384	-96.4715
Winneconne	WI	44.1113	-88.712
Winnemucca	NV	40.9644	-117.7246
Winner	SD	43.3776	-99.8551
Winnetka	IL	42.1062	-87.7428
Winnetoon	NE	42.5135	-97.9601
Winnett	MT	47.0043	-108.3466
Winnfield	LA	31.924	-92.6425
Winnie	TX	29.8167	-94.3807
Winnsboro	LA	32.1647	-91.7206
Winnsboro	SC	34.3702	-81.0906
Winnsboro	TX	32.9559	-95.2903
Winnsboro Mills	SC	34.3558	-81.0698
Winona	KS	39.0617	-101.2449
Winona	MN	44.0513	-91.6681
Winona	MO	37.0042	-91.327
Winona	MS	33.4903	-89.7293
Winona	TX	32.4926	-95.1774
Winona Lake	IN	41.2171	-85.8131
Winooski	VT	44.4956	-73.1849
Winside	NE	42.1774	-97.1754
Winslow	AR	35.8015	-94.1318
Winslow	AZ	35.0242	-110.7093
Winslow	IL	42.493	-89.7949
Winslow	IN	38.3827	-87.2122
Winslow	ME	44.5534	-69.6085
Winslow	NE	41.6101	-96.5047
Winslow West	AZ	34.9926	-110.7068
Winsted	CT	41.9258	-73.0675
Winsted	MN	44.9582	-94.0503
Winston	MO	39.8699	-94.1417
Winston	MT	46.4684	-111.6652
Winston	NM	33.3461	-107.6487
Winston	OR	43.1201	-123.4245
Winston-Salem	NC	36.1029	-80.2608
Winstonville	MS	33.9123	-90.7529
Winter	WI	45.8221	-91.013
Winter Beach	FL	27.7149	-80.4243
Winter Garden	FL	28.5412	-81.5912
Winter Gardens	CA	32.8375	-116.9266
Winter Harbor	ME	44.3928	-68.0917
Winter Haven	FL	28.0458	-81.7327
Winter Park	CO	39.8785	-105.7828
Winter Park	FL	28.5966	-81.3457
Winter Springs	FL	28.6881	-81.27
Wintergreen	VA	37.9059	-78.9287
Winterhaven	CA	32.7372	-114.6378
Winterport	ME	44.6481	-68.8613
Winters	CA	38.5333	-121.9755
Winters	TX	31.9491	-99.9593
Wintersburg	AZ	33.4196	-112.8676
Winterset	IA	41.3499	-94.0181
Winterstown	PA	39.8408	-76.6174
Wintersville	OH	40.378	-80.7099
Winterville	GA	33.9666	-83.2816
Winterville	MS	33.5024	-91.0603
Winterville	NC	35.5287	-77.4001
Winthrop	AR	33.8308	-94.3542
Winthrop	IA	42.4708	-91.7374
Winthrop	MA	42.3755	-70.9706
Winthrop	ME	44.3234	-69.9508
Winthrop	MN	44.5423	-94.36
Winthrop	NY	44.8036	-74.81
Winthrop	WA	48.4716	-120.1791
Winthrop Harbor	IL	42.4806	-87.8296
Winton	CA	37.3854	-120.6174
Winton	MN	47.9292	-91.8013
Winton	NC	36.3894	-76.9347
Wiota	IA	41.4008	-94.8873
Wiota	WI	42.6367	-89.9493
Wisacky	SC	34.1466	-80.1914
Wiscasset	ME	44.0108	-69.678
Wiscon	FL	28.541	-82.4661
Wisconsin Dells	WI	43.6384	-89.7758
Wisconsin Rapids	WI	44.3929	-89.8267
Wisdom	MT	45.61	-113.4457
Wise	VA	36.9769	-82.5811
Wise River	MT	45.7944	-112.9438
Wiseman	AK	67.4813	-150.159
Wishek	ND	46.2556	-99.5545
Wishram	WA	45.6613	-120.9714
Wisner	LA	31.9804	-91.6551
Wisner	NE	41.9897	-96.9149
Wister	OK	34.9697	-94.7206
Witches Woods	CT	41.9464	-72.0742
Withamsville	OH	39.0628	-84.2808
Withee	WI	44.9508	-90.5988
Witherbee	NY	44.0823	-73.5338
Witmer	PA	40.0506	-76.2102
Witt	IL	39.2538	-89.3488
Wittenberg	WI	44.8269	-89.1666
Wittmann	AZ	33.775	-112.5251
Witts Springs	AR	35.7703	-92.8823
Wixom	MI	42.5228	-83.5302
Wixon Valley	TX	30.7645	-96.3186
Woburn	MA	42.4887	-71.1544
Woden	IA	43.2308	-93.9114
Wofford Heights	CA	35.715	-118.4727
Wolbach	NE	41.4017	-98.3902
Wolcott	CO	39.7036	-106.6793
Wolcott	IN	40.759	-87.0421
Wolcott	NY	43.2228	-76.8121
Wolcott	VT	44.5518	-72.4701
Wolcottville	IN	41.5255	-85.3665
Wolf Creek	MT	47.0059	-112.0701
Wolf Creek	UT	41.3253	-111.8288
Wolf Creek Colony	SD	43.3528	-97.616
Wolf Lake	MI	43.2444	-86.1123
Wolf Lake	MN	46.8101	-95.3503
Wolf Point	MT	48.0931	-105.6414
Wolf Summit	WV	39.2821	-80.4621
Wolf Trap	VA	38.9373	-77.2829
Wolfdale	PA	40.1978	-80.3001
Wolfe	TX	33.3685	-96.072
Wolfeboro	NH	43.5936	-71.2116
Wolfforth	TX	33.509	-102.0051
Wolfhurst	OH	40.0689	-80.7808
Wolflake	IN	41.3279	-85.4901
Wolford	ND	48.4975	-99.7038
Wollochet	WA	47.2827	-122.5771
Wolsey	SD	44.4108	-98.4739
Wolverine	MI	45.2736	-84.6055
Wolverine Lake	MI	42.5533	-83.4864
Wolverton	MN	46.563	-96.7362
Womelsdorf	PA	40.367	-76.1868
Womelsdorf (Coalton)	WV	38.898	-79.9637
Womens Bay	AK	57.687	-152.6847
Wonder Lake	IL	42.3834	-88.35
Wonderland Homes	SD	44.2041	-103.3445
Wonewoc	WI	43.6535	-90.2242
Wood	OR	45.5358	-122.4205
Wood	PA	40.1665	-78.1386
Wood	SD	43.4971	-100.4802
Wood Dale	IL	41.9663	-87.9809
Wood Heights	MO	39.3417	-94.163
Wood Lake	MN	44.6513	-95.5358
Wood Lake	NE	42.6383	-100.2371
Wood River	IL	38.8633	-90.0776
Wood River	NE	40.8196	-98.6042
Wood-Ridge	NJ	40.8502	-74.0871
Woodacre	CA	38.0052	-122.6383
Woodall	OK	35.8246	-95.0823
Woodbine	GA	30.9599	-81.7181
Woodbine	IA	41.7363	-95.7111
Woodbine	KS	38.7956	-96.9593
Woodbine	NJ	39.2283	-74.8096
Woodbourne	NY	41.7611	-74.5977
Woodbourne	PA	40.202	-74.8872
Woodbranch	TX	30.1813	-95.1836
Woodbridge	CA	38.1721	-121.3089
Woodbridge	NJ	40.5529	-74.2869
Woodbridge	VA	38.6406	-77.2551
Woodburn	IA	41.0109	-93.5963
Woodburn	IN	41.1287	-84.8502
Woodburn	KY	36.8415	-86.5311
Woodburn	OR	45.1473	-122.8604
Woodburn	VA	38.8494	-77.2265
Woodbury	GA	32.9852	-84.582
Woodbury	KY	37.1832	-86.6349
Woodbury	MN	44.9063	-92.9237
Woodbury	NJ	39.8379	-75.1515
Woodbury	NY	41.3275	-74.1021
Woodbury	PA	40.2253	-78.366
Woodbury	TN	35.8247	-86.0724
Woodbury Center	CT	41.5439	-73.2049
Woodbury Heights	NJ	39.8133	-75.1506
Woodcliff Lake	NJ	41.026	-74.0611
Woodcock	PA	41.7541	-80.0846
Woodcreek	TX	30.0266	-98.1115
Woodcrest	CA	33.8789	-117.3687
Woodfield	SC	34.0592	-80.9306
Woodfin	NC	35.6461	-82.5944
Woodford	SC	33.6687	-81.112
Woodford	WI	42.6473	-89.8572
Woodhaven	MI	42.1345	-83.2351
Woodhull	IL	41.1784	-90.3222
Woodinville	WA	47.7577	-122.1468
Woodlake	CA	36.4128	-119.1007
Woodlake	VA	37.4201	-77.6772
Woodland	AL	33.3756	-85.3974
Woodland	CA	38.6712	-121.75
Woodland	GA	32.7882	-84.5612
Woodland	IL	40.7151	-87.7311
Woodland	MD	39.6083	-78.9501
Woodland	ME	45.1582	-67.4097
Woodland	MI	42.7268	-85.1344
Woodland	MN	44.9498	-93.5214
Woodland	MS	33.7797	-89.0507
Woodland	NC	36.3306	-77.2149
Woodland	PA	41.007	-78.3407
Woodland	UT	40.5838	-111.2358
Woodland	WA	45.9182	-122.7535
Woodland Beach	MI	41.9417	-83.314
Woodland Heights	PA	41.4113	-79.7015
Woodland Hills	KY	38.2393	-85.5298
Woodland Hills	NE	40.7516	-96.4236
Woodland Hills	UT	40.0134	-111.656
Woodland Mills	TN	36.4767	-89.1104
Woodland Park	CO	38.9982	-105.059
Woodland Park	NE	42.0542	-97.3452
Woodland Park	NJ	40.8899	-74.1944
Woodlands	CA	35.0289	-120.5524
Woodlawn	AR	33.9667	-92.0452
Woodlawn	IL	38.3283	-89.0345
Woodlawn	KY	39.0909	-84.4728
Woodlawn	MD	39.3055	-76.7478
Woodlawn	NC	36.118	-79.2959
Woodlawn	OH	39.2556	-84.4711
Woodlawn	VA	36.7388	-80.8095
Woodlawn Beach	FL	30.3881	-86.996
Woodlawn Heights	IN	40.1185	-85.6969
Woodlawn Park	KY	38.2614	-85.6307
Woodlawn Park	OK	35.5096	-97.6499
Woodloch	TX	30.2172	-95.413
Woodlyn	PA	39.8774	-75.3445
Woodlynne	NJ	39.9165	-75.0955
Woodman	WI	43.0925	-90.7978
Woodmere	LA	29.8387	-90.0774
Woodmere	NY	40.6374	-73.7212
Woodmere	OH	41.4599	-81.4799
Woodmont	CT	41.2216	-72.9951
Woodmoor	CO	39.1048	-104.8436
Woodmore	MD	38.9234	-76.7779
Woodridge	IL	41.7374	-88.0441
Woodridge	NY	41.7184	-74.58
Woodruff	AZ	34.7919	-110.0259
Woodruff	KS	39.9876	-99.4316
Woodruff	SC	34.7451	-82.0375
Woodruff	UT	41.5212	-111.1639
Woodruff	WI	45.8944	-89.6912
Woods Bay	MT	48.0142	-114.0669
Woods Creek	WA	47.8774	-121.9026
Woods Cross	UT	40.8732	-111.9178
Woods Hole	MA	41.5287	-70.6665
Woods Landing-Jelm	WY	41.1015	-106.0288
Woodsboro	MD	39.534	-77.3099
Woodsboro	TX	28.2378	-97.3254
Woodsburgh	NY	40.6212	-73.7062
Woodsdale	OH	39.4328	-84.4847
Woodsfield	OH	39.763	-81.1168
Woodside	CA	37.4222	-122.2586
Woodside	DE	39.0711	-75.5677
Woodside	PA	40.23	-74.8594
Woodside East	DE	39.0675	-75.5376
Woodson	AR	34.5397	-92.2225
Woodson	IL	39.6274	-90.2256
Woodson	TX	33.0149	-99.0534
Woodson Terrace	MO	38.7286	-90.36
Woodstock	AL	33.2175	-87.1484
Woodstock	GA	34.1031	-84.513
Woodstock	IL	42.3095	-88.4353
Woodstock	MN	44.011	-96.0967
Woodstock	NY	42.0432	-74.1167
Woodstock	OH	40.1736	-83.5281
Woodstock	VA	38.8721	-78.5171
Woodstock	VT	43.6234	-72.513
Woodston	KS	39.4539	-99.0983
Woodstown	NJ	39.6502	-75.3262
Woodsville	NH	44.1416	-72.0268
Woodsville	NY	42.579	-77.7338
Woodville	AL	34.6295	-86.2836
Woodville	CA	36.0927	-119.2012
Woodville	FL	30.3151	-84.2688
Woodville	GA	33.6655	-83.1181
Woodville	MS	31.1029	-91.2993
Woodville	OH	41.451	-83.364
Woodville	TX	30.7744	-94.4225
Woodville	WI	44.9483	-92.2851
Woodville Farm Labor Camp	CA	36.0832	-119.1479
Woodward	IA	41.8528	-93.9207
Woodward	OK	36.4248	-99.4047
Woodward	PA	40.8996	-77.3457
Woodway	TX	31.4983	-97.2308
Woodway	WA	47.7879	-122.388
Woodworth	LA	31.1739	-92.5204
Woodworth	ND	47.1422	-99.3042
Woodworth	OH	40.9768	-80.6562
Woody	CA	35.7081	-118.8144
Woody Creek	CO	39.2709	-106.8883
Wooldridge	MO	38.9066	-92.5214
Woolrich	PA	41.1857	-77.3711
Woolsey	GA	33.3629	-84.407
Woolstock	IA	42.5648	-93.8431
Woonsocket	RI	42.0017	-71.4999
Woonsocket	SD	44.0542	-98.2717
Wooster	AR	35.1999	-92.4502
Wooster	IN	41.2067	-85.7376
Wooster	OH	40.817	-81.9315
Wopsononock	PA	40.566	-78.4495
Worcester	MA	42.2695	-71.8078
Worcester	NY	42.6141	-74.7398
Worcester	VT	44.37	-72.5501
Worden	IL	38.9311	-89.8402
Worden	MT	45.9623	-108.1623
Worland	WY	44.0204	-107.9617
World Golf	FL	29.968	-81.4901
Worley	ID	47.4005	-116.9193
Wormleysburg	PA	40.2606	-76.9103
Worth	IL	41.6882	-87.7926
Worth	MO	40.4045	-94.4465
Wortham	MO	37.8397	-90.6035
Wortham	TX	31.7902	-96.4616
Worthing	SD	43.33	-96.7682
Worthington	IA	42.3979	-91.1207
Worthington	IN	39.1184	-86.9798
Worthington	KY	38.5511	-82.735
Worthington	MN	43.6287	-95.5997
Worthington	MO	40.4085	-92.6893
Worthington	OH	40.0969	-83.0202
Worthington	PA	40.838	-79.635
Worthington	WV	39.4577	-80.264
Worthington Hills	KY	38.3093	-85.527
Worthington Springs	FL	29.9336	-82.4085
Worthville	KY	38.6101	-85.0669
Worthville	PA	41.0245	-79.1411
Worton	MD	39.2707	-76.0918
Wounded Knee	SD	43.1435	-102.3682
Woxall	PA	40.3183	-75.453
Wrangell	AK	56.1808	-132.0268
Wray	CO	40.08	-102.2286
Wren	OH	40.8027	-84.7723
Wrens	GA	33.2074	-82.3876
Wrenshall	MN	46.6217	-92.3841
Wright	FL	30.4441	-86.642
Wright	KS	37.7753	-99.8905
Wright	MN	46.6725	-93.0069
Wright	MO	38.8322	-91.0356
Wright	OK	34.0663	-95.007
Wright	WY	43.7492	-105.4948
Wright-Patterson AFB	OH	39.8228	-84.0485
Wrightsboro	NC	34.2876	-77.9301
Wrightstown	NJ	40.0256	-74.6319
Wrightstown	WI	44.3271	-88.1756
Wrightsville	AR	34.6207	-92.2196
Wrightsville	GA	32.7268	-82.7191
Wrightsville	PA	40.0239	-76.5312
Wrightsville Beach	NC	34.213	-77.7979
Wrightwood	CA	34.346	-117.6276
Wrigley	TN	35.8998	-87.3537
Wurtemburg	PA	40.8554	-80.2481
Wurtland	KY	38.5496	-82.779
Wurtsboro	NY	41.5761	-74.4856
Wurtsboro Hills	NY	41.596	-74.5101
Wyaconda	MO	40.3922	-91.9261
Wyalusing	PA	41.6726	-76.2612
Wyandanch	NY	40.7491	-73.3635
Wyandotte	MI	42.2107	-83.1572
Wyandotte	OK	36.8071	-94.7293
Wyanet	IL	41.3609	-89.5827
Wyano	PA	40.2015	-79.6939
Wyatt	IN	41.5283	-86.1666
Wyatt	MO	36.9603	-89.1695
Wyboo	SC	33.5657	-80.2153
Wye	MT	46.9523	-114.1331
Wyeville	WI	44.0279	-90.3861
Wykoff	MN	43.7087	-92.2674
Wylandville	PA	40.2099	-80.1263
Wyldwood	TX	30.1287	-97.4774
Wylie	TX	33.0358	-96.5202
Wymore	NE	40.1228	-96.6642
Wynantskill	NY	42.6889	-73.6447
Wyncote	PA	40.0915	-75.1463
Wyndham	VA	37.6922	-77.6107
Wyndmere	ND	46.2641	-97.1312
Wyndmoor	PA	40.0856	-75.1941
Wynnburg	TN	36.33	-89.4686
Wynne	AR	35.2352	-90.7885
Wynnedale	IN	39.8325	-86.2002
Wynnewood	OK	34.6428	-97.1625
Wynnewood	PA	39.9976	-75.2692
Wynona	OK	36.5458	-96.3264
Wynot	NE	42.7398	-97.1697
Wyocena	WI	43.4932	-89.3018
Wyola	MT	45.1153	-107.3738
Wyoming	DE	39.1124	-75.5649
Wyoming	IA	42.0595	-91.0052
Wyoming	IL	41.0638	-89.7729
Wyoming	MI	42.8903	-85.7067
Wyoming	MN	45.3399	-92.9684
Wyoming	NY	42.824	-78.0844
Wyoming	OH	39.2297	-84.4816
Wyoming	PA	41.3057	-75.8429
Wyoming	RI	41.5135	-71.6891
Wyomissing	PA	40.3347	-75.9661
Wytheville	VA	36.9534	-81.0884
Xenia	IL	38.6373	-88.6375
Xenia	OH	39.6831	-83.9408
Y-O Ranch	WY	42.0352	-104.923
Yaak	MT	48.8299	-115.6864
Yabucoa	PR	18.0463	-65.883
Yachats	OR	44.3118	-124.1014
Yacolt	WA	45.8652	-122.4063
Yadkin College	NC	35.8721	-80.3861
Yadkinville	NC	36.1316	-80.6593
Yah-ta-hey	NM	35.6291	-108.7927
Yakima	WA	46.5909	-120.5494
Yakutat	AK	59.5636	-139.6062
Yalaha	FL	28.7447	-81.8225
Yale	IA	41.7751	-94.3578
Yale	IL	39.1203	-88.0246
Yale	KS	37.4894	-94.6474
Yale	MI	43.1283	-82.7976
Yale	OK	36.1151	-96.7011
Yale	SD	44.4335	-97.9879
Yamhill	OR	45.3408	-123.1845
Yampa	CO	40.153	-106.9085
Yancey	TX	29.1471	-99.1426
Yanceyville	NC	36.4102	-79.3294
Yankee Hill	CA	39.7007	-121.5147
Yankee Hill	NE	40.7657	-96.7329
Yankee Lake	OH	41.2682	-80.5679
Yankeetown	FL	29.0319	-82.7632
Yankton	SD	42.8898	-97.3927
Yantis	TX	32.9285	-95.5774
Yaphank	NY	40.831	-72.9317
Yarborough Landing	AR	33.7188	-94.0093
Yardley	PA	40.2403	-74.8389
Yardville	NJ	40.1866	-74.6631
Yarmouth	IA	41.0245	-91.3221
Yarmouth	ME	43.8038	-70.1886
Yarmouth Port	MA	41.7071	-70.2209
Yarnell	AZ	34.2282	-112.7629
Yarnell	PA	41.0003	-77.8143
Yarrow Point	WA	47.6446	-122.22
Yarrowsburg	MD	39.3762	-77.6843
Yates	IL	40.7776	-90.0139
Yates Center	KS	37.8675	-95.7548
Yatesboro	PA	40.8005	-79.3328
Yatesville	GA	32.9134	-84.1427
Yatesville	PA	41.3038	-75.7822
Yauco	PR	18.0348	-66.8621
Yaurel	PR	18.0301	-66.056
Yazoo	MS	32.8622	-90.408
Yeadon	PA	39.9325	-75.2527
Yeager	OK	35.1568	-96.34
Yeagertown	PA	40.6411	-77.5803
Yeehaw Junction	FL	27.7032	-80.8836
Yeguada	PR	18.4839	-66.8802
Yellow Bluff	AL	31.9623	-87.4774
Yellow Pine	ID	44.9607	-115.4854
Yellow Springs	OH	39.7984	-83.892
Yellow Springs	PA	40.5177	-78.1956
Yellville	AR	36.2288	-92.6861
Yelm	WA	46.9426	-122.6432
Yelvington	KY	37.8491	-86.9779
Yemassee	SC	32.6783	-80.8479
Yeoman	IN	40.6677	-86.7238
Yerington	NV	38.9555	-119.1101
Yermo	CA	34.9067	-116.8233
Yettem	CA	36.4857	-119.2557
Yetter	IA	42.3161	-94.8432
Yoakum	TX	29.2932	-97.147
Yoder	KS	37.9455	-97.8681
Yoder	WY	41.917	-104.2954
Yoe	PA	39.9096	-76.6366
Yogaville	VA	37.6679	-78.6893
Yolo	CA	38.7405	-121.8093
Yonah	GA	34.6442	-83.743
Yoncalla	OR	43.6002	-123.2924
Yonkers	NY	40.9459	-73.8674
Yorba Linda	CA	33.889	-117.7721
York	AL	32.5006	-88.2914
York	AZ	32.9163	-109.1954
York	MT	46.718	-111.7529
York	ND	48.3132	-99.5733
York	NE	40.8704	-97.5927
York	NY	42.8696	-77.8872
York	PA	39.9648	-76.7318
York	SC	34.9983	-81.2331
York Harbor	ME	43.143	-70.6475
York Haven	PA	40.1104	-76.715
York Springs	PA	40.0093	-77.1159
Yorkana	PA	39.976	-76.5847
Yorketown	NJ	40.3059	-74.3389
Yorklyn	PA	39.9929	-76.6428
Yorkshire	NY	42.5234	-78.4755
Yorkshire	OH	40.3255	-84.4951
Yorkshire	VA	38.789	-77.4499
Yorktown	IA	40.7353	-95.1543
Yorktown	IN	40.1819	-85.5082
Yorktown	TX	28.9828	-97.505
Yorktown	VA	37.234	-76.5182
Yorktown Heights	NY	41.2706	-73.7747
Yorkville	IL	41.6617	-88.4286
Yorkville	NY	43.1124	-75.274
Yorkville	OH	40.1538	-80.7071
Yorkville	TN	36.0976	-89.1183
Yorkville	WI	42.7201	-88.0014
Yosemite Lakes	CA	37.1854	-119.7721
Yosemite Valley	CA	37.7425	-119.5776
Yosemite West	CA	37.6482	-119.7182
Young	AZ	34.1241	-110.9383
Young America	IN	40.5682	-86.3487
Young Harris	GA	34.9346	-83.8477
Youngstown	NY	43.2496	-79.0422
Youngstown	OH	41.0991	-80.6459
Youngstown	PA	40.2798	-79.3659
Youngsville	LA	30.0958	-91.9965
Youngsville	NC	36.0196	-78.4859
Youngsville	NM	36.195	-106.5669
Youngsville	PA	41.8525	-79.3167
Youngtown	AZ	33.585	-112.3049
Youngwood	PA	40.2443	-79.5807
Yountville	CA	38.3935	-122.3655
Ypsilanti	MI	42.2444	-83.6212
Ypsilanti	ND	46.7834	-98.561
Yreka	CA	41.724	-122.6316
Yuba	CA	39.1298	-121.6415
Yuba	WI	43.5365	-90.4268
Yucaipa	CA	34.0336	-117.0429
Yucca	AZ	34.863	-114.1461
Yucca Valley	CA	34.1233	-116.4216
Yukon	OK	35.5184	-97.7662
Yukon	PA	40.2144	-79.6885
Yulee	FL	30.6354	-81.5696
Yuma	AZ	32.5163	-114.5218
Yuma	CO	40.1225	-102.7156
Yuma	TN	35.8438	-88.3372
Yuma Proving Ground	AZ	32.8652	-114.4369
Yutan	NE	41.243	-96.3957
Yznaga	TX	26.3285	-97.815
Zachary	LA	30.6644	-91.1658
Zaleski	OH	39.2819	-82.3943
Zalma	MO	37.1428	-90.0817
Zanesfield	OH	40.3386	-83.6779
Zanesville	IN	40.9154	-85.2799
Zanesville	OH	39.956	-82.0135
Zap	ND	47.2851	-101.9237
Zapata	TX	26.9022	-99.2614
Zapata Ranch	TX	26.3588	-97.823
Zarate	TX	26.3199	-98.6369
Zarephath	NJ	40.5346	-74.5724
Zavalla	TX	31.1585	-94.4189
Zayante	CA	37.0892	-122.0409
Zeandale	KS	39.1628	-96.4279
Zearing	IA	42.1589	-93.2972
Zeb	OK	35.7966	-95.0551
Zeba	MI	46.7877	-88.4118
Zebulon	GA	33.091	-84.3395
Zebulon	NC	35.8295	-78.3142
Zeeland	MI	42.8142	-86.0143
Zeeland	ND	45.9729	-99.8324
Zeigler	IL	37.9057	-89.0533
Zelienople	PA	40.7857	-80.1387
Zellwood	FL	28.7219	-81.5732
Zemple	MN	47.3207	-93.7859
Zena	NY	42.0234	-74.0853
Zena	OK	36.5084	-94.8481
Zenda	KS	37.4441	-98.282
Zenith Colony	MT	48.8688	-112.3423
Zephyr	TX	31.6792	-98.7912
Zephyr Cove	NV	39.0133	-119.9236
Zephyrhills	FL	28.2407	-82.179
Zephyrhills North	FL	28.2521	-82.1653
Zephyrhills South	FL	28.2152	-82.1885
Zephyrhills West	FL	28.231	-82.2053
Zia Pueblo	NM	35.53	-106.717
Zihlman	MD	39.674	-78.9131
Zillah	WA	46.4084	-120.2727
Zilwaukee	MI	43.4836	-83.9245
Zimmerman	MN	45.4406	-93.5961
Zinc	AR	36.284	-92.9144
Zion	IL	42.4599	-87.8511
Zion	OK	35.7878	-94.6425
Zion	PA	40.9168	-77.6908
Zion	SC	34.2588	-79.3117
Zionsville	IN	39.9915	-86.3217
Zoar	OH	40.613	-81.423
Zoar	WI	45.0055	-88.8748
Zolfo Springs	FL	27.4926	-81.7868
Zortman	MT	47.9167	-108.509
Zuehl	TX	29.5051	-98.1522
Zumbro Falls	MN	44.2878	-92.4271
Zumbrota	MN	44.2952	-92.6729
Zuni Pueblo	NM	35.0694	-108.8558
Zurich	KS	39.2323	-99.4347
Zurich	MT	48.586	-109.0302
Zwingle	IA	42.2972	-90.6874
Zwolle	LA	31.6394	-93.6411`;

// Pipe-separated "name|country|lat|lng".
const WORLD_RAW = `London|GB|51.5074|-0.1278
Toronto|CA|43.6532|-79.3832
Vancouver|CA|49.2827|-123.1207
Montreal|CA|45.5019|-73.5674
Ottawa|CA|45.4215|-75.6972
Calgary|CA|51.0447|-114.0719
Longueuil|CA|45.5312|-73.5182
Dublin|IE|53.3498|-6.2603
Paris|FR|48.8566|2.3522
Berlin|DE|52.5200|13.4050
Munich|DE|48.1351|11.5820
Amsterdam|NL|52.3676|4.9041
Madrid|ES|40.4168|-3.7038
Barcelona|ES|41.3874|2.1686
Lisbon|PT|38.7223|-9.1393
Rome|IT|41.9028|12.4964
Milan|IT|45.4642|9.1900
Zurich|CH|47.3769|8.5417
Stockholm|SE|59.3293|18.0686
Copenhagen|DK|55.6761|12.5683
Oslo|NO|59.9139|10.7522
Helsinki|FI|60.1699|24.9384
Warsaw|PL|52.2297|21.0122
Prague|CZ|50.0755|14.4378
Vienna|AT|48.2082|16.3738
Budapest|HU|47.4979|19.0402
Bucharest|RO|44.4268|26.1025
Novi Sad|RS|45.2671|19.8335
Belgrade|RS|44.7866|20.4489
Athens|GR|37.9838|23.7275
Istanbul|TR|41.0082|28.9784
Tel Aviv|IL|32.0853|34.7818
Dubai|AE|25.2048|55.2708
Doha|QA|25.2854|51.5310
Riyadh|SA|24.7136|46.6753
Cairo|EG|30.0444|31.2357
Lagos|NG|6.5244|3.3792
Nairobi|KE|-1.2921|36.8219
Johannesburg|ZA|-26.2041|28.0473
Cape Town|ZA|-33.9249|18.4241
Port Gentil|GA|-0.7193|8.7815
Mumbai|IN|19.0760|72.8777
Bengaluru|IN|12.9716|77.5946
Bangalore|IN|12.9716|77.5946
Hyderabad|IN|17.3850|78.4867
Pune|IN|18.5204|73.8567
Chennai|IN|13.0827|80.2707
Gurgaon|IN|28.4595|77.0266
New Delhi|IN|28.6139|77.2090
Singapore|SG|1.3521|103.8198
Hong Kong|HK|22.3193|114.1694
Shanghai|CN|31.2304|121.4737
Beijing|CN|39.9042|116.4074
Shenzhen|CN|22.5431|114.0579
Wuxi|CN|31.4912|120.3119
Suzhou|CN|31.2989|120.5853
Tokyo|JP|35.6762|139.6503
Osaka|JP|34.6937|135.5023
Seoul|KR|37.5665|126.9780
Taipei|TW|25.0330|121.5654
Penang|MY|5.4141|100.3288
Kuala Lumpur|MY|3.1390|101.6869
Bangkok|TH|13.7563|100.5018
Rayong|TH|12.6814|101.2816
Jakarta|ID|-6.2088|106.8456
Manila|PH|14.5995|120.9842
Ho Chi Minh City|VN|10.8231|106.6297
Hanoi|VN|21.0278|105.8342
Vung Tau|VN|10.3460|107.0843
Sydney|AU|-33.8688|151.2093
Melbourne|AU|-37.8136|144.9631
Brisbane|AU|-27.4698|153.0251
Perth|AU|-31.9505|115.8605
Auckland|NZ|-36.8485|174.7633
Wellington|NZ|-41.2866|174.7756
Mexico City|MX|19.4326|-99.1332
Guadalajara|MX|20.6597|-103.3496
Monterrey|MX|25.6866|-100.3161
Sao Paulo|BR|-23.5505|-46.6333
Rio de Janeiro|BR|-22.9068|-43.1729
Buenos Aires|AR|-34.6037|-58.3816
Santiago|CL|-33.4489|-70.6693
Bogota|CO|4.7110|-74.0721
Lima|PE|-12.0464|-77.0428`;

let us: Map<string, LatLng> | null = null;
let world: Map<string, LatLng> | null = null;

function buildUs(): Map<string, LatLng> {
  const m = new Map<string, LatLng>();
  for (const line of US_RAW.split("\n")) {
    const p = line.split("\t");
    if (p.length !== 4) continue;
    m.set(p[0].toLowerCase() + "|" + p[1].toLowerCase(), { lat: +p[2], lng: +p[3] });
  }
  return m;
}

function buildWorld(): Map<string, LatLng> {
  const m = new Map<string, LatLng>();
  for (const line of WORLD_RAW.split("\n")) {
    const p = line.split("|");
    if (p.length !== 4) continue;
    m.set(p[0].toLowerCase(), { lat: +p[2], lng: +p[3] });
  }
  return m;
}

// Strips what a posting wraps around a place name: "New York, NY (HQ)", "Remote - Austin, TX",
// "Greater Boston Area".
function tidy(s: string): string {
  return s
    .replace(/\([^)]*\)/g, " ")
    .replace(/^\s*(remote|hybrid|onsite|on-site|in-office)\s*[-:,]\s*/i, "")
    .replace(/\b(hq|headquarters|metro|metropolitan|greater|area|region|office)\b/gi, " ")
    .replace(/[.]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Resolve a place name to coordinates. Returns null when the string names no place this table
 * knows, which callers treat as "cannot be ranked by distance" rather than as an error.
 */
export function lookupPlace(raw: string): LatLng | null {
  const s = tidy(raw || "");
  if (!s) return null;
  if (!us) us = buildUs();
  if (!world) world = buildWorld();

  const parts = s.split(",").map((p) => tidy(p)).filter(Boolean);
  if (parts.length === 0) return null;

  const city = parts[0].toLowerCase();

  if (parts.length >= 2) {
    const regionRaw = parts[1].toLowerCase();
    const region = STATE_ABBR[regionRaw] ?? regionRaw;
    if (/^[a-z]{2}$/.test(region)) {
      const hit = us.get(city + "|" + region);
      if (hit) return hit;
    }
  }

  // "Toronto, Canada", "London, England", or a bare city name: the city alone identifies it.
  return world.get(city) ?? null;
}

// The same table read the other way, for when the live place search is down: US towns whose name
// starts with what was typed, and the town nearest a point.
export interface UsPlace extends LatLng {
  label: string;
}
const STATE_NAME = Object.fromEntries(
  Object.entries(STATE_ABBR)
    .filter(([name]) => name.length > 3)
    .map(([name, ab]) => [ab, name.replace(/\b(?!of\b)[a-z]/g, (x) => x.toUpperCase())]),
);
let list: (UsPlace & { city: string; st: string })[] | null = null;
function places() {
  list ??= US_RAW.split("\n").flatMap((line) => {
    const [city, st, lat, lng] = line.split("\t");
    const state = STATE_NAME[(st ?? "").toLowerCase()];
    return lng && state ? [{ city: city.toLowerCase(), st: st.toLowerCase(), label: `${city}, ${state}`, lat: +lat, lng: +lng }] : [];
  });
  return list;
}

export function suggestPlaces(query: string): UsPlace[] {
  const [city = "", region = ""] = query.toLowerCase().split(",").map((x) => x.trim().replace(/[.]/g, ""));
  if (city.length < 2) return [];
  return places()
    .filter((p) => p.city.startsWith(city) && (!region || p.st === region || STATE_NAME[p.st].toLowerCase().startsWith(region)))
    .sort((a, b) => Number(b.city === city) - Number(a.city === city) || a.city.length - b.city.length)
    .slice(0, 8);
}

export function nearestPlace(lat: number, lng: number): UsPlace | null {
  const far = (p: LatLng) => Math.hypot(p.lat - lat, (p.lng - lng) * Math.cos((lat * Math.PI) / 180));
  const best = places().reduce((a, b) => (far(b) < far(a) ? b : a));
  return far(best) < 0.2 ? best : null; // about 14 miles
}
